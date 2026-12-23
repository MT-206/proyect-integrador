// Topologías de red
const topologias = {
  estrella: {
    texto: "Todos los equipos se conectan a un dispositivo central (switch). Es fácil de administrar y una falla en un cable no afecta al resto, pero si el switch falla, la red se detiene.",
    svg: () => {
      const n = [[100,20],[170,70],[140,125],[60,125],[30,70]];
      return n.map(p => `<line x1="100" y1="70" x2="${p[0]}" y2="${p[1]}"/>`).join("") +
        n.map(p => `<circle class="nodo" cx="${p[0]}" cy="${p[1]}" r="10"/>`).join("") +
        `<rect class="centro" x="88" y="58" width="24" height="24" rx="3"/>`;
    }
  },
  bus: {
    texto: "Los equipos comparten un único cable troncal. Es económico y simple, pero un corte en el cable interrumpe la red y el rendimiento baja al aumentar los equipos.",
    svg: () => {
      const x = [30,75,125,170];
      return `<line x1="15" y1="70" x2="185" y2="70"/>` +
        x.map((v,i) => { const y = i%2 ? 115 : 25;
          return `<line x1="${v}" y1="70" x2="${v}" y2="${y}"/><circle class="nodo" cx="${v}" cy="${y}" r="10"/>`; }).join("");
    }
  },
  anillo: {
    texto: "Cada equipo se conecta con el siguiente formando un círculo cerrado. Los datos viajan en una dirección; una interrupción en el anillo puede afectar a todos.",
    svg: () => {
      const n = [[100,20],[170,60],[145,120],[55,120],[30,60]];
      let d = "M" + n.map(p => p.join(",")).join(" L") + " Z";
      return `<path d="${d}"/>` + n.map(p => `<circle class="nodo" cx="${p[0]}" cy="${p[1]}" r="10"/>`).join("");
    }
  }
};
const diagrama = document.getElementById("diagrama");
const desc = document.getElementById("descTopo");
function mostrar(nombre) {
  diagrama.innerHTML = topologias[nombre].svg();
  desc.textContent = topologias[nombre].texto;
  document.querySelectorAll(".tabs button").forEach(b =>
    b.setAttribute("aria-selected", b.dataset.t === nombre));
}
document.querySelectorAll(".tabs button").forEach(b =>
  b.addEventListener("click", () => mostrar(b.dataset.t)));
mostrar("estrella");

// Lista de ensamblaje con progreso
const cajas = document.querySelectorAll("#pasos input");
function actualizar() {
  const hechas = [...cajas].filter(c => c.checked).length;
  document.getElementById("barra").style.width = (hechas / cajas.length * 100) + "%";
  document.getElementById("contador").textContent = hechas + " de " + cajas.length + " pasos completados";
  cajas.forEach(c => c.closest("li").classList.toggle("hecho", c.checked));
}
cajas.forEach(c => c.addEventListener("change", actualizar));
actualizar();

// Menú: resalta la sección visible
const enlaces = document.querySelectorAll("#menu a");
const obs = new IntersectionObserver(entradas => {
  entradas.forEach(e => {
    if (e.isIntersecting) enlaces.forEach(a =>
      a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  });
}, { rootMargin: "-30% 0px -60% 0px" });
document.querySelectorAll("section").forEach(s => obs.observe(s));


// ===== Registro de equipos (se guarda en localStorage) =====
const CLAVE = "equiposRed";
const nombresTipo = { router:"Router", switch:"Switch", pc:"PC de escritorio", laptop:"Laptop", servidor:"Servidor", impresora:"Impresora" };
const form = document.getElementById("formEquipo");
const cuerpo = document.querySelector("#tablaEquipos tbody");
const mensaje = document.getElementById("mensaje");
const campos = { nombre:form.nombre, tipo:form.tipo, ip:form.ip, conexion:form.conexion, ubicacion:form.ubicacion };

function cargar() {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado === null) return [  // ejemplos la primera vez que se abre la página
      { nombre:"Router sala", tipo:"router", ip:"192.168.1.1", conexion:"Ethernet", ubicacion:"Sala" },
      { nombre:"Switch lab", tipo:"switch", ip:"192.168.1.2", conexion:"Ethernet", ubicacion:"Laboratorio" },
      { nombre:"Laptop de Ana", tipo:"laptop", ip:"192.168.1.10", conexion:"Wi-Fi", ubicacion:"Dormitorio" }
    ];
    const datos = JSON.parse(guardado);
    return Array.isArray(datos) ? datos : [];
  } catch (e) { return []; }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(equipos)); return true; } catch (e) { return false; }
}
let equipos = cargar();

function celda(texto) {
  const td = document.createElement("td");
  td.textContent = texto;   // textContent evita que se inyecte HTML
  return td;
}
function dibujar() {
  cuerpo.innerHTML = "";
  if (equipos.length === 0) {
    const tr = document.createElement("tr");
    tr.className = "vacio";
    const td = celda("Aún no hay equipos. Agrega el primero con el formulario.");
    td.colSpan = 7;
    tr.appendChild(td);
    cuerpo.appendChild(tr);
  }
  equipos.forEach((eq, i) => {
    const tr = document.createElement("tr");
    const tdImg = document.createElement("td");
    const img = document.createElement("img");
    img.src = String(eq.foto || "").startsWith("data:image/") ? eq.foto : icono(eq.tipo);
    img.alt = nombresTipo[eq.tipo] || "Equipo";
    tdImg.appendChild(img);
    tr.appendChild(tdImg);
    tr.appendChild(celda(eq.nombre));
    tr.appendChild(celda(nombresTipo[eq.tipo] || eq.tipo));
    tr.appendChild(celda(eq.ip));
    tr.appendChild(celda(eq.conexion));
    tr.appendChild(celda(eq.ubicacion));
    const tdBtn = document.createElement("td");
    const b = document.createElement("button");
    b.type = "button"; b.className = "borrar"; b.textContent = "Eliminar";
    b.setAttribute("aria-label", "Eliminar " + eq.nombre);
    b.addEventListener("click", () => { equipos.splice(i, 1); guardar(); dibujar(); aviso("Equipo eliminado."); });
    tdBtn.appendChild(b);
    tr.appendChild(tdBtn);
    cuerpo.appendChild(tr);
  });
  document.getElementById("contadorEquipos").textContent =
    equipos.length + (equipos.length === 1 ? " equipo registrado" : " equipos registrados");
}
function aviso(texto, esError) {
  mensaje.textContent = texto;
  mensaje.classList.toggle("error", !!esError);
}
function ipValida(ip) {
  const p = ip.split(".");
  return p.length === 4 && p.every(n => /^\d{1,3}$/.test(n) && Number(n) <= 255);
}

form.addEventListener("submit", e => {
  e.preventDefault();
  Object.values(campos).forEach(c => c.classList.remove("error"));
  const dato = {
    nombre: campos.nombre.value.trim(), tipo: campos.tipo.value, ip: campos.ip.value.trim(),
    conexion: campos.conexion.value, ubicacion: campos.ubicacion.value.trim(), foto
  };
  if (!dato.nombre || !dato.ubicacion) {
    (dato.nombre ? campos.ubicacion : campos.nombre).classList.add("error");
    return aviso("Completa todos los campos.", true);
  }
  if (!ipValida(dato.ip)) {
    campos.ip.classList.add("error");
    return aviso("La IP no es válida. Usa cuatro números de 0 a 255, como 192.168.1.10.", true);
  }
  if (equipos.some(eq => eq.ip === dato.ip)) {
    campos.ip.classList.add("error");
    return aviso("Esa IP ya está asignada a otro equipo.", true);
  }
  equipos.push(dato);
  const ok = guardar(); dibujar();
  form.reset(); quitarFoto();
  if (ok) aviso("Equipo agregado correctamente.");
  else aviso("Se agregó, pero no se pudo guardar en el navegador (puede estar lleno).", true);
  campos.nombre.focus();
});
document.getElementById("vaciar").addEventListener("click", () => {
  if (equipos.length && confirm("¿Borrar todos los equipos de la tabla?")) {
    equipos = []; guardar(); dibujar(); aviso("Tabla vaciada.");
  }
});
dibujar();

// ===== Imagen del dispositivo: galería por tipo o foto propia =====
function icono(tipo) { return "img/" + (nombresTipo[tipo] ? tipo : "pc") + ".svg"; }
let foto = "";
const inputFoto = document.getElementById("foto");
const btnQuitar = document.getElementById("quitarFoto");
const botones = document.querySelectorAll(".galeria button");

function actualizarVista() {
  document.getElementById("vista").src = foto || icono(campos.tipo.value);
  botones.forEach(b => b.setAttribute("aria-pressed", b.dataset.tipo === campos.tipo.value));
  btnQuitar.hidden = !foto;
}
function quitarFoto() {
  foto = "";
  inputFoto.value = "";
  actualizarVista();
}
botones.forEach(b => b.addEventListener("click", () => { campos.tipo.value = b.dataset.tipo; actualizarVista(); }));
campos.tipo.addEventListener("change", actualizarVista);
btnQuitar.addEventListener("click", quitarFoto);

// La foto se reduce a 320 px como máximo para que quepa en localStorage
inputFoto.addEventListener("change", () => {
  const archivo = inputFoto.files[0];
  if (!archivo) return;
  const url = URL.createObjectURL(archivo);
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 320 / Math.max(img.width, img.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.width * k);
    lienzo.height = Math.round(img.height * k);
    const ctx = lienzo.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    foto = lienzo.toDataURL("image/jpeg", 0.8);
    URL.revokeObjectURL(url);
    actualizarVista();
    aviso("Foto lista. Ahora agrega el equipo.");
  };
  img.onerror = () => { URL.revokeObjectURL(url); quitarFoto(); aviso("No se pudo leer esa imagen. Prueba con JPG o PNG.", true); };
  img.src = url;
});
