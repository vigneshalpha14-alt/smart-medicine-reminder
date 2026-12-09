/**
 * serial.js - Real Web Serial API implementation (115200 baud, newline-delimited JSON).
 * Never fakes connection status; only reports connected after port.open() succeeds.
 */
window.SerialManager = (() => {
  const BAUD_RATE = 115200;

  let port = null;
  let reader = null;
  let writer = null;
  let readableStreamClosed = null;
  let writableStreamClosed = null;
  let keepReading = false;
  let connected = false;

  let callbacks = {
    onConnectionChange: () => {},
    onJsonMessage: () => {},
    onLog: () => {},
    onError: () => {},
  };

  function isSupported() {
    return "serial" in navigator;
  }

  function checkEnvironment() {
    if (!window.isSecureContext) {
      callbacks.onError(
        "Web Serial API requires a secure HTTPS context (or localhost). Deploy to GitHub Pages or serve over localhost."
      );
      return false;
    }
    if (!isSupported()) {
      callbacks.onError(
        "Web Serial API is not supported in this browser. Please use desktop Google Chrome or Microsoft Edge."
      );
      return false;
    }
    return true;
  }

  async function readLoop() {
    let buffer = "";
    const textDecoder = new TextDecoderStream();
    readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
    reader = textDecoder.readable.getReader();

    try {
      while (keepReading) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value) continue;

        buffer += value;
        let newlineIdx;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIdx).trim();
          buffer = buffer.slice(newlineIdx + 1);
          if (!line) continue;

          callbacks.onLog("rx", line);
          try {
            const parsed = JSON.parse(line);
            callbacks.onJsonMessage(parsed);
          } catch {
            // Non-JSON ESP32 boot/ROM log lines are logged to the serial monitor without crashing.
          }
        }
      }
    } catch (err) {
      if (keepReading) {
        callbacks.onLog("err", `Serial read error: ${err.message}`);
        callbacks.onError(`Serial connection lost: ${err.message}`);
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    }
  }

  async function connect() {
    if (!checkEnvironment()) return false;
    if (connected) return true;

    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: BAUD_RATE });

      const textEncoder = new TextEncoderStream();
      writableStreamClosed = textEncoder.readable.pipeTo(port.writable);
      writer = textEncoder.writable.getWriter();

      connected = true;
      keepReading = true;
      callbacks.onConnectionChange(true);
      callbacks.onLog("rx", `Port opened at ${BAUD_RATE} baud.`);

      // Start background read loop
      readLoop().then(() => {
        if (connected) {
          handleUnexpectedDisconnect();
        }
      });

      // Request initial status & time from ESP32
      await sendCommand({ type: "getStatus" });
      return true;
    } catch (err) {
      connected = false;
      keepReading = false;
      if (err.name === "NotFoundError") {
        // User cancelled the port selection dialog
        return false;
      }
      const msg =
        err.name === "NetworkError"
          ? "Failed to open serial port. Make sure COM3 (or your selected port) is not open in Arduino Serial Monitor."
          : `Connection error: ${err.message}`;
      callbacks.onError(msg);
      callbacks.onLog("err", msg);
      callbacks.onConnectionChange(false);
      return false;
    }
  }

  async function handleUnexpectedDisconnect() {
    await cleanupStreams();
    connected = false;
    callbacks.onConnectionChange(false);
    callbacks.onError("ESP32 USB serial device disconnected.");
    callbacks.onLog("err", "USB serial device disconnected.");
  }

  async function cleanupStreams() {
    keepReading = false;
    try {
      if (reader) await reader.cancel();
    } catch {
      // ignore
    }
    try {
      if (readableStreamClosed) await readableStreamClosed.catch(() => {});
    } catch {
      // ignore
    }
    try {
      if (writer) {
        await writer.close();
        writer.releaseLock();
      }
    } catch {
      // ignore
    }
    try {
      if (writableStreamClosed) await writableStreamClosed.catch(() => {});
    } catch {
      // ignore
    }
    try {
      if (port) await port.close();
    } catch {
      // ignore
    }
    reader = null;
    writer = null;
    readableStreamClosed = null;
    writableStreamClosed = null;
    port = null;
  }

  async function disconnect() {
    if (!connected && !port) return;
    await cleanupStreams();
    connected = false;
    callbacks.onConnectionChange(false);
    callbacks.onLog("rx", "Disconnected from ESP32.");
  }

  async function sendCommand(obj) {
    if (!connected || !writer) {
      callbacks.onError("Cannot send command: ESP32 is not connected.");
      return false;
    }
    try {
      const payload = JSON.stringify(obj) + "\n";
      await writer.write(payload);
      callbacks.onLog("tx", payload.trim());
      return true;
    } catch (err) {
      callbacks.onLog("err", `Write error: ${err.message}`);
      callbacks.onError(`Failed to send command: ${err.message}`);
      return false;
    }
  }

  function init(opts) {
    callbacks = { ...callbacks, ...opts };
    checkEnvironment();

    if (isSupported()) {
      navigator.serial.addEventListener("disconnect", (event) => {
        if (port && event.target === port) {
          handleUnexpectedDisconnect();
        }
      });
    }
  }

  return {
    init,
    connect,
    disconnect,
    sendCommand,
    isConnected: () => connected,
    isSupported,
  };
})();
