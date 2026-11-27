const $ = (id) => document.getElementById(id);
const defaultCharacters = [
  { id: "shelby", name: "الريس شلبي", subtitle: "بورسعيدي • كبير ومبحوح", voiceId: "", icon: "♟" }
];
let characters = loadCharacters();
let selectedId = characters[0]?.id;
let audioUrl = null;

function loadCharacters() {
  try {
    const saved = JSON.parse(localStorage.getItem("cvs_characters") || "null");
    return Array.isArray(saved) && saved.length ? saved : defaultCharacters;
  } catch { return defaultCharacters; }
}
function persist() { localStorage.setItem("cvs_characters", JSON.stringify(characters)); }
function renderCharacters() {
  $("characters").innerHTML = "";
  characters.forEach(ch => {
    const card = document.createElement("button");
    card.className = "character" + (ch.id === selectedId ? " selected" : "");
    card.innerHTML = `<span class="avatar">${ch.icon || "♫"}</span><b></b><small></small>${ch.id === selectedId ? '<span class="selected-mark">✓</span>' : ""}`;
    card.querySelector("b").textContent = ch.name;
    card.querySelector("small").textContent = ch.subtitle || "شخصية صوتية";
    card.addEventListener("click", () => { selectedId = ch.id; renderCharacters(); });
    $("characters").appendChild(card);
  });
}
renderCharacters();

$("script").addEventListener("input", () => $("charCount").textContent = `${$("script").value.length} / 5000`);
$("clearText").onclick = () => { $("script").value = ""; $("charCount").textContent = "0 / 5000"; $("script").focus(); };
["speed","stability","style"].forEach(id => $(id).addEventListener("input", () => $(id+"Val").textContent = Number($(id).value).toFixed(2)));

function openModal() { $("modal").classList.remove("hidden"); $("newName").focus(); }
function closeModal() { $("modal").classList.add("hidden"); $("newName").value = ""; $("newVoice").value = ""; }
$("addCharacter").onclick = openModal;
$("closeModal").onclick = closeModal;
$("cancelModal").onclick = closeModal;
$("saveCharacter").onclick = () => {
  const name = $("newName").value.trim(), voiceId = $("newVoice").value.trim();
  if (!name || !voiceId) { alert("اكتب اسم الشخصية وVoice ID."); return; }
  const id = "ch_" + Date.now();
  characters.push({ id, name, voiceId, subtitle: "شخصية مضافة", icon: "♫" });
  selectedId = id; persist(); renderCharacters(); closeModal();
};

$("generate").onclick = async () => {
  const character = characters.find(c => c.id === selectedId);
  const text = $("script").value.trim();
  $("message").textContent = "";
  $("result").classList.add("hidden");
  if (!text) { $("message").textContent = "اكتب الحوار الأول."; return; }
  if (!character?.voiceId) { $("message").textContent = "الشخصية دي لسه محتاجة Voice ID. أضفه من زر «إضافة شخصية» أو حدّث بيانات الريس شلبي."; return; }
  const btn = $("generate");
  btn.disabled = true; btn.textContent = "جاري توليد الصوت...";
  try {
    const response = await fetch("/api/generate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text, voiceId: character.voiceId,
        speed: $("speed").value, stability: $("stability").value, style: $("style").value
      })
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || "حصلت مشكلة أثناء التوليد.");
    }
    const blob = await response.blob();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(blob);
    $("audio").src = audioUrl;
    $("download").href = audioUrl;
    $("download").download = `${character.name.replace(/[^\p{L}\p{N}-]+/gu,"-")}.mp3`;
    $("resultName").textContent = character.name;
    $("result").classList.remove("hidden");
    $("message").textContent = "";
  } catch (e) {
    $("message").textContent = e.message + (e.message.includes("Voice ID") ? "" : " راجع إعدادات الربط ومفتاح الخدمة.");
  } finally {
    btn.disabled = false; btn.innerHTML = "<span>✦</span> توليد الصوت";
  }
};
