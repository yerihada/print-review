/** Existing Google Sheets `결과` sheet-compatible review record. */
const STORAGE_KEY = "print-case-checks-v1";
const fields = ["cut", "detail", "sample", "upload"];
const labels = { cut:"컷수 확인", detail:"확대/상세컷", sample:"샘플 위치", upload:"실 업로드" };
const $ = (s) => document.querySelector(s);
let checks = loadChecks(); let toastTimer;
function blankChecks(){return Array.from({length:72},(_,i)=>({no:i+1,cut:false,detail:false,sample:false,upload:false}));}
function loadChecks(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));return Array.isArray(saved)&&saved.length===72?saved:blankChecks();}catch{return blankChecks();}}
function completed(item){return fields.every(field=>item[field]);}
function persist(){localStorage.setItem(STORAGE_KEY,JSON.stringify(checks));}
function render(){const query=$("#search-input").value.trim();const filter=$("#filter-select").value;const rows=checks.filter(item=>(!query||String(item.no).includes(query))&&(filter==="all"||(filter==="complete"?completed(item):!completed(item))));const done=checks.filter(completed).length;$("#complete-count").textContent=`${done}건`;$("#incomplete-count").textContent=`${72-done}건`;$("#completion-rate").textContent=`${Math.round(done/72*100)}%`;$("#shown-count").textContent=`${rows.length}건 표시`;$("#empty-message").hidden=rows.length>0;$("#check-table").innerHTML=rows.map(item=>`<tr class="${completed(item)?"complete-row":""}"><td>${item.no}</td>${fields.map(field=>`<td><input class="check-input" type="checkbox" aria-label="${item.no}번 ${labels[field]}" data-no="${item.no}" data-field="${field}" ${item[field]?"checked":""}></td>`).join("")}<td><span class="badge ${completed(item)?"complete":"incomplete"}">${completed(item)?"완료":"미완료"}</span></td></tr>`).join("");}
function notice(message){clearTimeout(toastTimer);$("#toast").textContent=message;$("#toast").classList.add("show");toastTimer=setTimeout(()=>$("#toast").classList.remove("show"),2600);}
$("#check-table").addEventListener("change",event=>{const input=event.target;if(!input.matches(".check-input"))return;checks[Number(input.dataset.no)-1][input.dataset.field]=input.checked;persist();render();});
$("#search-input").addEventListener("input",render);$("#filter-select").addEventListener("change",render);
$("#check-all-button").onclick=()=>{checks=checks.map(item=>({...item,cut:true,detail:true,sample:true,upload:true}));persist();render();notice("전체 검수 항목을 선택했습니다.");};
$("#clear-all-button").onclick=()=>{if(!confirm("72건의 모든 체크를 해제할까요?"))return;checks=blankChecks();persist();render();notice("모든 검수 항목을 해제했습니다.");};
$("#save-button").onclick=async()=>{const button=$("#save-button"),done=checks.filter(completed).length;button.disabled=true;button.textContent="저장 중…";try{await new Promise(resolve=>setTimeout(resolve,450));persist();notice(`검수 결과가 저장되었습니다. (${done}건 중 ${done}건 완료)`);}catch{notice("저장에 실패했습니다. 다시 시도해주세요.");}finally{button.disabled=false;button.textContent="검수 결과 저장";}};
render();
