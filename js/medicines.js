/**
 * medicines.js - CRUD management for stored medicines.
 */
window.MedicineManager = (() => {
  let medicines = [];
  let onChangeCallback = null;

  const form = () => document.getElementById("medicineForm");
  const editIdInput = () => document.getElementById("medicineEditId");
  const nameInput = () => document.getElementById("medicineName");
  const dosageInput = () => document.getElementById("medicineDosage");
  const timingSelect = () => document.getElementById("medicineTiming");
  const formTitle = () => document.getElementById("medicineFormTitle");
  const cancelBtn = () => document.getElementById("cancelEditMedicineBtn");
  const tableBody = () => document.getElementById("medicinesTableBody");
  const countBadge = () => document.getElementById("medicineCountBadge");
  const datalist = () => document.getElementById("savedMedicinesDatalist");

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function render() {
    const tbody = tableBody();
    const dl = datalist();
    countBadge().textContent = `${medicines.length} item${medicines.length === 1 ? "" : "s"}`;

    if (dl) {
      dl.innerHTML = medicines
        .map((m) => `<option value="${escapeHtml(m.name)}"></option>`)
        .join("");
    }

    if (medicines.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" class="muted-text">No medicines added yet. Use the form to add your first medicine.</td></tr>`;
      return;
    }

    tbody.innerHTML = medicines
      .map(
        (m) => `
      <tr>
        <td><strong>${escapeHtml(m.name)}</strong></td>
        <td>${escapeHtml(m.dosage)}</td>
        <td><span class="badge badge-blue">${escapeHtml(m.timing)}</span></td>
        <td>
          <div class="form-actions">
            <button class="btn btn-sm btn-secondary" data-action="edit" data-id="${m.id}" type="button">Edit</button>
            <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${m.id}" type="button">Delete</button>
          </div>
        </td>
      </tr>`
      )
      .join("");
  }

  function resetForm() {
    editIdInput().value = "";
    form().reset();
    formTitle().textContent = "Add New Medicine";
    cancelBtn().classList.add("hidden");
  }

  function notifyChange() {
    StorageService.saveMedicines(medicines);
    render();
    if (typeof onChangeCallback === "function") onChangeCallback(medicines);
  }

  function init(onChange) {
    onChangeCallback = onChange;
    medicines = StorageService.getMedicines();
    render();

    form().addEventListener("submit", (e) => {
      e.preventDefault();
      const name = nameInput().value.trim();
      const dosage = dosageInput().value.trim();
      const timing = timingSelect().value;
      if (!name || !dosage) return;

      const editId = editIdInput().value;
      if (editId) {
        const idx = medicines.findIndex((m) => m.id === editId);
        if (idx !== -1) {
          medicines[idx] = { ...medicines[idx], name, dosage, timing };
          DashboardUI.showToast(`Updated "${name}"`, "success");
        }
      } else {
        medicines.push({
          id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name,
          dosage,
          timing,
        });
        DashboardUI.showToast(`Added "${name}"`, "success");
      }

      resetForm();
      notifyChange();
    });

    cancelBtn().addEventListener("click", resetForm);

    tableBody().addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const { action, id } = btn.dataset;
      const med = medicines.find((m) => m.id === id);
      if (!med) return;

      if (action === "edit") {
        editIdInput().value = med.id;
        nameInput().value = med.name;
        dosageInput().value = med.dosage;
        timingSelect().value = med.timing;
        formTitle().textContent = "Edit Medicine";
        cancelBtn().classList.remove("hidden");
      } else if (action === "delete") {
        medicines = medicines.filter((m) => m.id !== id);
        if (editIdInput().value === id) resetForm();
        DashboardUI.showToast(`Deleted "${med.name}"`, "success");
        notifyChange();
      }
    });
  }

  return {
    init,
    getAll: () => [...medicines],
    reload() {
      medicines = StorageService.getMedicines();
      render();
    },
  };
})();
