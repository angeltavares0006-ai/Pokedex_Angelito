const grid = document.getElementById("grid");
const count = document.getElementById("count");
const loader = document.getElementById("loader");
const searchInput = document.getElementById("search");

const filterButtons = document.querySelectorAll(".filter-btn");
const typeList = document.getElementById("typeList");
const toggleTypes = document.getElementById("toggleTypes");

const modal = document.getElementById("modal");
const modalImg = document.getElementById("modal-img");
const modalName = document.getElementById("modal-name");
const statsDiv = document.getElementById("stats");
const abilitiesDiv = document.getElementById("abilities");
const movesDiv = document.getElementById("moves");

let pokemons = [];
let currentFilter = "all";
let currentType = "";

/* ===== LISTAS OFICIALES ===== */

const STARTER_FAMILIES = [
  // Gen 1
  "bulbasaur","ivysaur","venusaur",
  "charmander","charmeleon","charizard",
  "squirtle","wartortle","blastoise",

  // Gen 2
  "chikorita","bayleef","meganium",
  "cyndaquil","quilava","typhlosion",
  "totodile","croconaw","feraligatr",

  // Gen 3
  "treecko","grovyle","sceptile",
  "torchic","combusken","blaziken",
  "mudkip","marshtomp","swampert",

  // Gen 4
  "turtwig","grotle","torterra",
  "chimchar","monferno","infernape",
  "piplup","prinplup","empoleon",

  // Gen 5
  "snivy","servine","serperior",
  "tepig","pignite","emboar",
  "oshawott","dewott","samurott",

  // Gen 6
  "chespin","quilladin","chesnaught",
  "fennekin","braixen","delphox",
  "froakie","frogadier","greninja",

  // Gen 7
  "rowlet","dartrix","decidueye",
  "litten","torracat","incineroar",
  "popplio","brionne","primarina",

  // Gen 8
  "grookey","thwackey","rillaboom",
  "scorbunny","raboot","cinderace",
  "sobble","drizzile","inteleon",

  // Gen 9
  "sprigatito","floragato","meowscarada",
  "fuecoco","crocalor","skeledirge",
  "quaxly","quaxwell","quaquaval"
];

const PSEUDO_FINALS = [
  "dragonite","tyranitar","salamence","metagross",
  "garchomp","hydreigon","goodra","kommo-o",
  "dragapult","baxcalibur"
];

/* ===== TIPOS ===== */

const TYPES = [
"normal","fire","water","grass","electric","ice","fighting","poison",
"ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"
];

TYPES.forEach(t=>{
  const btn = document.createElement("div");
  btn.textContent = t;
  btn.className = "filter-btn";
  btn.onclick = ()=>{
    document.querySelector(".type-active")?.classList.remove("type-active");
    if(currentType === t){
      currentType = "";
    } else {
      btn.classList.add("type-active");
      currentType = t;
    }
    render();
  };
  typeList.appendChild(btn);
});

toggleTypes.onclick = ()=> typeList.classList.toggle("active");

/* ===== CARGA COMPLETA ===== */

async function loadAll(){
  const res = await fetch("https://pokeapi.co/api/v2/pokemon?limit=2000");
  const data = await res.json();

  const detailed = await Promise.all(
    data.results.map(async p => {
      const pokemon = await fetch(p.url).then(r=>r.json());
      const species = await fetch(pokemon.species.url).then(r=>r.json());

      return {
        ...pokemon,
        isLegendary: species.is_legendary,
        isBaby: species.is_baby,
        evolvesFrom: species.evolves_from_species?.name || null
      };
    })
  );

  pokemons = detailed;
  loader.style.display = "none";
  render();
}

/* ===== HELPERS ===== */

function isStarterFamily(p){
  return STARTER_FAMILIES.includes(p.name);
}

function isPseudo(p){
  return PSEUDO_FINALS.includes(p.name) ||
         PSEUDO_FINALS.includes(p.evolvesFrom);
}

function isMega(name){
  return name.includes("-mega");
}

function isRegional(name){
  return /(alola|galar|hisui|paldea)/.test(name);
}

function isGigamax(name){
  return name.endsWith("-gmax");
}

function isParadox(name){
  return name.startsWith("iron-") ||
         /(great|brute|flutter|slither|sandy|roaring|walking|raging)/.test(name);
}

/* ===== RENDER ===== */

function render(){
  grid.innerHTML="";
  const search = searchInput.value.toLowerCase();

  let filtered = pokemons.filter(p=>{
    if(!p.name.includes(search)) return false;
    if(currentType && !p.types.some(t=>t.type.name===currentType)) return false;

    if(currentFilter==="legendary") return p.isLegendary;
    if(currentFilter==="baby") return p.isBaby;
    if(currentFilter==="starter") return isStarterFamily(p);
    if(currentFilter==="pseudo") return isPseudo(p);
    if(currentFilter==="mega") return isMega(p.name);
    if(currentFilter==="regional") return isRegional(p.name);
    if(currentFilter==="gmax") return isGigamax(p.name);
    if(currentFilter==="paradox") return isParadox(p.name);

    return true;
  });

  count.textContent = `${filtered.length} Pokémon`;

  filtered.forEach(p=>{
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <img src="${p.sprites.front_default}">
      <h4>${p.name}</h4>
    `;
    card.onclick = ()=>openModal(p);
    grid.appendChild(card);
  });
}

/* ===== MODAL ===== */

function openModal(p){
  modal.classList.add("active");
  modalImg.src = p.sprites.other["official-artwork"]?.front_default || p.sprites.front_default;
  modalName.textContent = p.name;

  statsDiv.innerHTML = p.stats.map(s=>`${s.stat.name}: ${s.base_stat}`).join("<br>");
  abilitiesDiv.innerHTML = p.abilities.map(a=>`<span class="badge">${a.ability.name}</span>`).join("");
  movesDiv.innerHTML = p.moves.slice(0,15).map(m=>`<span class="badge">${m.move.name}</span>`).join("");
}

modal.onclick = e=>{
  if(e.target === modal) modal.classList.remove("active");
};

searchInput.addEventListener("input", render);

filterButtons.forEach(btn=>{
  btn.onclick = ()=>{
    document.querySelector(".filter-btn.active")?.classList.remove("active");
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    render();
  };
});

loadAll();