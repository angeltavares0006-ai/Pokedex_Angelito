const { createApp } = Vue;

/* ===== BASES ===== */

const STARTER_BASES = [
  "bulbasaur","charmander","squirtle",
  "chikorita","cyndaquil","totodile",
  "treecko","torchic","mudkip",
  "turtwig","chimchar","piplup",
  "snivy","tepig","oshawott",
  "chespin","fennekin","froakie",
  "rowlet","litten","popplio",
  "grookey","scorbunny","sobble",
  "sprigatito","fuecoco","quaxly"
];

const PSEUDO_BASES = [
  "dratini","larvitar","bagon","beldum",
  "gible","deino","goomy","jangmo-o",
  "dreepy","frigibax"
];

const BIRDS = [
  "pidgey","spearow","hoothoot","taillow",
  "starly","pidove","fletchling",
  "pikipek","rookidee","wattrel"
];

const REGIONALS = ["-alola","-galar","-hisui","-paldea"];
const ALTERNATES = ["-mega","-primal","-origin","-therian"];

createApp({

  data() {
    return {
      pokemones: [],
      busqueda: "",
      tipoSeleccionado: "",
      filtroCategoria: "",
      paginaActual: 1,
      porPagina: 20,
      mostrarFormulario: false,
      nuevoNombre: "",
      nuevoTipo: "",
      nuevoLegendario: "false",
      cargando: false
    }
  },

  computed: {

    tiposUnicos() {
      const tipos = new Set();
      this.pokemones.forEach(p => {
        p.type.forEach(t => tipos.add(t));
      });
      return [...tipos];
    },

    pokemonesFiltrados() {
      return this.pokemones.filter(p => {

        const coincideNombre =
          p.name.toLowerCase().includes(this.busqueda.toLowerCase());

        const coincideTipo =
          this.tipoSeleccionado === "" ||
          p.type.includes(this.tipoSeleccionado);

        let coincideCategoria = true;

        switch (this.filtroCategoria) {
          case "legendario":
            coincideCategoria = p.legendary;
            break;
          case "starter":
            coincideCategoria = p.starterLine;
            break;
          case "pseudo":
            coincideCategoria = p.pseudoLine;
            break;
          case "ave":
            coincideCategoria = p.regionalBirdLine;
            break;
          case "regional":
            coincideCategoria = p.regionalForm;
            break;
          case "alternativo":
            coincideCategoria = p.alternateForm;
            break;
        }

        return coincideNombre && coincideTipo && coincideCategoria;
      });
    },

    totalPaginas() {
      return Math.ceil(this.pokemonesFiltrados.length / this.porPagina);
    },

    pokemonesPaginados() {
      const inicio = (this.paginaActual - 1) * this.porPagina;
      return this.pokemonesFiltrados.slice(inicio, inicio + this.porPagina);
    }

  },

  methods: {

    async cargarPokemon() {

      const cache = localStorage.getItem("pokedex1025_v2");
      if (cache) {
        this.pokemones = JSON.parse(cache);
        return;
      }

      this.cargando = true;

      const limite = 1025;
      const resLista = await fetch(
        `https://pokeapi.co/api/v2/pokemon?limit=${limite}`
      );
      const dataLista = await resLista.json();

      const bloques = 50;
      let resultados = [];

      for (let i = 0; i < dataLista.results.length; i += bloques) {

        const grupo = dataLista.results.slice(i, i + bloques);

        const promesas = grupo.map(async (pokemon) => {

          const [resPokemon, resSpecies] = await Promise.all([
            fetch(pokemon.url),
            fetch(pokemon.url.replace("pokemon/", "pokemon-species/"))
          ]);

          const dataPokemon = await resPokemon.json();
          const dataSpecies = await resSpecies.json();

          // EVOLUTION CHAIN
          const resEvolution = await fetch(dataSpecies.evolution_chain.url);
          const dataEvolution = await resEvolution.json();

          const chainNames = [];
          let chain = dataEvolution.chain;

          while (chain) {
            chainNames.push(chain.species.name);
            chain = chain.evolves_to[0];
          }

          return {
            id: dataPokemon.id,
            name: dataPokemon.name,
            type: dataPokemon.types.map(t => t.type.name),
            legendary: dataSpecies.is_legendary,
            sprite: dataPokemon.sprites.other['official-artwork'].front_default,
            custom: false,

            starterLine: chainNames.some(name => STARTER_BASES.includes(name)),
            pseudoLine: chainNames.some(name => PSEUDO_BASES.includes(name)),
            regionalBirdLine: chainNames.some(name => BIRDS.includes(name)),
            regionalForm: REGIONALS.some(r => dataPokemon.name.includes(r)),
            alternateForm: ALTERNATES.some(a => dataPokemon.name.includes(a))
          };
        });

        const data = await Promise.all(promesas);
        resultados.push(...data);
      }

      this.pokemones = resultados;
      localStorage.setItem("pokedex1025_v2", JSON.stringify(resultados));
      this.cargando = false;
    },

    agregarPokemon() {

      if (!this.nuevoNombre.trim()) return;

      const nuevo = {
        id: Date.now(),
        name: this.nuevoNombre.toLowerCase(),
        type: [this.nuevoTipo.toLowerCase()],
        legendary: this.nuevoLegendario === "true",
        sprite: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/0.png",
        custom: true,
        starterLine: false,
        pseudoLine: false,
        regionalBirdLine: false,
        regionalForm: false,
        alternateForm: false
      };

      this.pokemones.unshift(nuevo);

      localStorage.setItem("pokedex1025_v2", JSON.stringify(this.pokemones));

      this.nuevoNombre = "";
      this.nuevoTipo = "";
      this.nuevoLegendario = "false";
      this.mostrarFormulario = false;
    }

  },

  mounted() {
    this.cargarPokemon();
  }

}).mount("#app");