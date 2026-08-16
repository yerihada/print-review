const STORAGE_KEY = "print-case-checks-v2";
const fields = ["cut", "detail", "sample", "upload"];
const labels = { cut: "컷수 확인", detail: "확대/상세컷", sample: "샘플 위치", upload: "실 업로드" };
const $ = (selector) => document.querySelector(selector);
let checks = loadChecks();
let toastTimer;

function loadChecks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(checks));
}

function completed(item) {
  return fields.every((field) => item[field]);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
}

function addImportPanel() {
  $(".controls").insertAdjacentHTML("beforebegin", `
    <section class="panel" aria-label="엑셀 목록 불러오기">
      <div class="table-heading"><div><h2>엑셀 목록 불러오기</h2><p>엑셀에서 첫 번째 열을 복사해 아래에 붙여넣으세요.</p></div></div>
      <textarea id="excel-paste" rows="5" placeholder="예:&#10;사례 1&#10;사례 2&#10;사례 3" style="width:100%; box-sizing:border-box; padding:12px; border:1px solid #cbd5e1; border-radius:8px; font:inherit; resize:vertical;"></textarea>
      <div class="control-actions" style="margin-top:12px;"><button class="button primary" id="import-button">붙여넣은 목록 불러오기</button></div>
    </section>
  `);

  $("#import-button").onclick = () => {
    const text = $("#excel-paste").value.trim();
    let names = text.split(/\r?\n/).map((line) => line.split("\t")[0].trim()).filter(Boolean);
    if (names.length && /^(번호|no\.?|id|순번|항목|이름)$/i.test(names[0])) names = names.slice(1);
    if (!names.length) return notice("엑셀에서 복사한 목록을 붙여넣어 주세요.");
    checks = names.map((name, index) => ({ id: index, no: name, cut: false, detail: false, sample: false, upload: false }));
    persist();
    $("#search-input").value = "";
    $("#filter-select").value = "all";
    render();
    notice(`${checks.length}개 항목을 불러왔습니다.`);
  };
}

function render() {
  const query = $("#search-input").value.trim().toLowerCase();
  const filter = $("#filter-select").value;
  const rows = checks.filter((item) => (!query || String(item.no).toLowerCase().includes(query)) && (filter === "all" || (filter === "complete" ? completed(item) : !completed(item))));
  const done = checks.filter(completed).length;
  const total = checks.length;
  $("#complete-count").textContent = `${done}건`;
  $("#incomplete-count").textContent = `${total - done}건`;
  $("#completion-rate").textContent = total ? `${Math.round((done / total) * 100)}%` : "0%";
  $("#shown-count").textContent = `${rows.length}건 표시`;
  $(".summary article strong").textContent = `${total}건`;
  $("#empty-message").hidden = rows.length > 0;
  $("#check-table").innerHTML = rows.map((item) => `
    <tr class="${completed(item) ? "complete-row" : ""}">
      <td>${escapeHtml(item.no)}</td>
      ${fields.map((field) => `<td><input class="check-input" type="checkbox" aria-label="${escapeHtml(item.no)} ${labels[field]}" data-index="${item.id}" data-field="${field}" ${item[field] ? "checked" : ""}></td>`).join("")}
      <td><span class="badge ${completed(item) ? "complete" : "incomplete"}">${completed(item) ? "완료" : "미완료"}</span></td>
    </tr>
  `).join("");
}

function notice(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2600);
}

$("#check-table").addEventListener("change", (event) => {
  const input = event.target;
  if (!input.matches(".check-input")) return;
  checks[Number(input.dataset.index)][input.dataset.field] = input.checked;
  persist();
  render();
});

$("#search-input").addEventListener("input", render);
$("#filter-select").addEventListener("change", render);
$("#check-all-button").onclick = () => {
  checks = checks.map((item) => ({ ...item, cut: true, detail: true, sample: true, upload: true }));
  persist(); render(); notice("전체 검수 항목을 선택했습니다.");
};
$("#clear-all-button").onclick = () => {
  if (!checks.length || !confirm(`${checks.length}건의 모든 체크를 해제할까요?`)) return;
  checks = checks.map((item) => ({ ...item, cut: false, detail: false, sample: false, upload: false }));
  persist(); render(); notice("모든 검수 항목을 해제했습니다.");
};
$("#save-button").onclick = () => {
  persist();
  const done = checks.filter(completed).length;
  notice(`검수 결과가 저장되었습니다. (${checks.length}건 중 ${done}건 완료)`);
};

addImportPanel();
render();
