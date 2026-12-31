// Modo claro u oscuro. Va antes de los estilos para que la pantalla no parpadee. Se recuerda en cada dispositivo.
window.ponerTema = t => { document.documentElement.dataset.theme = t; document.querySelector('meta[name="theme-color"]').content = t === "dark" ? "#000000" : "#F2F2F7"; };
try { if (localStorage.getItem("finanzas-tema") === "dark") window.ponerTema("dark"); } catch (e) {}
