// ============================================================================
// 🚀 FARMAPERFIL v4.0 - MOTOR INTEGRAL FIRESTORE + CLÍNICA AVANZADA
// ============================================================================
import { doc, getDoc, setDoc, deleteDoc, updateDoc, collection, getDocs, onSnapshot } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// ============================================================================
// 1. VARIABLES GLOBALES Y DICCIONARIOS CLÍNICOS
// ============================================================================
window.datosGlobales = {};
window.medicosData = [];
window.sobredosisValidadas = new Set();
window.interaccionesValidadas = new Set();
window.alertasEmitidas = new Set();
window.medicamentosPendientes = {};
window.nuevosSaldosParaManana = {};

window.isCargandoPerfil = false;
window.isModoHistorico = false;
window.hayCambiosSinGuardar = false;
window.datosSincronizados = true;
window.temporizadorGuardado = null;
window.temporizadorNavegacionCama = null;

window.tipoAlertaActual = "";
window.filaAlertaActiva = null;
window.datosInteraccionActiva = null;
window.datosAlergiaActiva = null;

window.inputActivo = null;
window.opcionResaltadaIndex = -1;
window.accionGestionSeleccionada = "";

const PROTOCOLOS_RESTRINGIDOS = {
    // Cardiología / Diabetología / Nefrología
    "dapagliflozina": { especialidad: "Cardiología / Diabetología / Nefrología", medicos: ["Dr. Escobar", "Dr. Garibaldi", "Dr. Palma", "Dr. Sanhueza", "Dra. Bustamante", "Dra. Pulido", "Dr. Rodríguez"] },
    "empagliflozina": { especialidad: "Cardiología", medicos: ["Dr. Escobar", "Dr. Garibaldi", "Dr. Palma"] },
    "sacubitrilo": { especialidad: "Cardiología", medicos: ["Dr. Escobar", "Dr. Garibaldi", "Dr. Palma"] },
    "valsartán": { especialidad: "Cardiología", medicos: ["Dr. Escobar", "Dr. Garibaldi", "Dr. Palma"] },
    "valsartan": { especialidad: "Cardiología", medicos: ["Dr. Escobar", "Dr. Garibaldi", "Dr. Palma"] },
    "vildagliptina": { especialidad: "Cardiología / Diabetología", medicos: ["Dr. Escobar", "Dr. Garibaldi", "Dr. Palma", "Dr. Sanhueza"] },
    "linagliptina": { especialidad: "Diabetología", medicos: ["Dr. Sanhueza"] },

    // Broncopulmonar (Dr. Stock)
    "budesonida/formoterol": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },
    "budesonida / formoterol": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },
    "formoterol": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },
    "tiotropio/olodaterol": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },
    "tiotropio / olodaterol": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },
    "tiotropio": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },
    "olodaterol": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },
    "mometasona 50": { especialidad: "Broncopulmonar", medicos: ["Dr. Stock"] },

    // Psiquiatría (Risperidona y Sertralina liberadas; Olanzapina solo restringida si > 10 mg/día)
    "bupropion": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "aripiprazol": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "litio": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "citalopram": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "ziprasidona": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "clozapina": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "eszopiclona": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "fluoxetina": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "flupentixol": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "lamotrigina": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "mirtazapina": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "olanzapina": { especialidad: "Psiquiatría (Dosis > 10 mg/día)", medicos: ["Equipo Psiquiatría"] },
    "zuclopentixol": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "paroxetina": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "trihexifenidilo": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "venlafaxina": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },
    "trazodona": { especialidad: "Psiquiatría", medicos: ["Equipo Psiquiatría"] },

    // Dermatología (Equipo Dermatología)
    "terbinafina": { especialidad: "Dermatología", medicos: ["Equipo Dermatología"] },
    "mometasona 0.1": { especialidad: "Dermatología", medicos: ["Equipo Dermatología"] },
    "mometasona 0,1": { especialidad: "Dermatología", medicos: ["Equipo Dermatología"] },
    "hidrocortisona 1%": { especialidad: "Dermatología", medicos: ["Equipo Dermatología"] },
    "mupirocina": { especialidad: "Dermatología", medicos: ["Equipo Dermatología"] },
    "clobetasol": { especialidad: "Dermatología", medicos: ["Equipo Dermatología"] }
};

const DB_LIQUIDOS = {
    "Amoxicilina 250 mg/5 mL": { mg: 250, ml: 5, total: 60 },
    "Amoxicilina 500 mg/5 mL": { mg: 500, ml: 5, total: 60 },
    "Ácido Ursodesoxicólico 250 mg/5 mL": { mg: 250, ml: 5, total: 200 },
    "Ácido Valproico 250 mg/5 mL": { mg: 250, ml: 5, total: 120 },
    "Azitromicina 200 mg/5 mL": { mg: 200, ml: 5, total: 30 },
    "Cefadroxilo 250 mg/5 mL": { mg: 250, ml: 5, total: 60 },
    "Levetiracetam 100 mg/mL": { mg: 100, ml: 1, total: 300 },
    "Paracetamol 120 mg/5 mL": { mg: 120, ml: 5, total: 60 },
    "Risperidona 1 mg/mL": { mg: 1, ml: 1, total: 30, gotas: "" },
    "N-Acetil-Cisteína 100 mg/mL": { mg: 100, ml: 1, total: 60 },
    "Sulfato Ferroso 125 mg/1 mL": { mg: 125, ml: 1, total: 30, gotas: "" },
    "Ferroso Sulfato 125 mg/mL": { mg: 125, ml: 1, total: 30, gotas: "" },
    "Sulfato de Zinc 5 mg/1 mL": { mg: 5, ml: 1, total: 30, gotas: "" },
    "Vitamina ACD 2500 UI/1 mL": { mg: 2500, ml: 1, total: 30, gotas: "" },
    "Tramadol 100 mg/1 mL": { mg: 100, ml: 1, total: 10, gotas: "" },
    "BioGaia (Probiótico)": { biogaia: true }
};

const CAMAS_URGENCIA_ADULTO = [
    "REA Camilla 1", "REA Camilla 2", "REA Camilla 3", "REA Camilla 4", "REA Camilla 5", "REA Camilla 6",
    "Proce 1", "Proce 2", "Proce 3", "Proce 4", "Proce 5", "Proce 6", "OH",
    "Camilla 1", "Camilla 2", "Camilla 3", "Camilla 4", "Camilla 5", "Camilla 6",
    "Pasillo Camilla 1", "Pasillo Camilla 2", "Pasillo Camilla 3", "Pasillo Camilla 4", "Pasillo Camilla 5", "Pasillo Camilla 6",
    "B4 Sillon 1", "B4 Sillon 2", "B4 Sillon 3", "B4 Sillon 4", "B1", "B2", "B3",
    "Sala Hidratación 1 Sillon 1", "Sala Hidratación 1 Sillon 2", "Sala Hidratación 1 Sillon 3", "Sala Hidratación 1 Sillon 4", "Sala Hidratación 1 Sillon 5", "Sala Hidratación 1 Sillon 6",
    "Sala Hidratación 2 Sillon 1", "Sala Hidratación 2 Sillon 2", "Sala Hidratación 2 Sillon 3", "Sala Hidratación 2 Sillon 4", "Sala Hidratación 2 Sillon 5",
    "Sala Hidratación 3 Sillon 1", "Sala Hidratación 3 Sillon 2", "Sala Hidratación 3 Sillon 3",
    "Sala Transitoria Cirugía Agudo Cama 25", "Sala Transitoria Cirugía Agudo Cama 26", "Sala Transitoria Cirugía Agudo Cama 27", "Sala Transitoria Cirugía Agudo Cama 28", "Sala Transitoria Cirugía Agudo Cama 29", "Sala Transitoria Cirugía Agudo Cama 30", "Sala Transitoria Cirugía Agudo Cama 31", "Sala Transitoria Cirugía Agudo Cama 32",
    "Hospitalización Box Urgencia Cama 5", "Hospitalización Box Urgencia Cama 6", "Hospitalización Box Urgencia Cama 7", "Hospitalización Box Urgencia Cama 8", "Hospitalización Box Urgencia Cama 9", "Hospitalización Box Urgencia Cama 10", "Hospitalización Box Urgencia Cama 11", "Hospitalización Box Urgencia Cama 12",
    "Sala 10 Cama 13", "Sala 10 Cama 14", "Sala 10 Cama 15", "Sala 10 Cama 16", "Sala 10 Cama 17", "Sala 10 Cama 18", "Sala 10 Cama 19", "Sala 10 Cama 20", "Sala 10 Cama 21", "Sala 10 Cama 22", "Sala 10 Cama 23", "Sala 10 Cama 24"
];

const mapaCamasHospital = {
    "medicina": { inicio: 1, fin: 40 },
    "cirugia": { inicio: 1, fin: 48 },
    "uci": { inicio: 1, fin: 17 },
    "uti": { inicio: 18, fin: 34 },
    "ucm": { inicio: 1, fin: 24 },
    "uce": { inicio: 1, fin: 34 },
    "pensionado": { inicio: 1, fin: 48 },
    "maternidad": { inicio: 1, fin: 42 },
    "pediatria": { inicio: 1, fin: 30 },
    "urgencia adulto hospitalizado": { personalizado: CAMAS_URGENCIA_ADULTO }
};

const dictDiagnosticos = {
    "hta": "Hipertensión Arterial",
    "dm2": "Diabetes Mellitus Tipo 2",
    "dm1": "Diabetes Mellitus Tipo 1",
    "acv": "Accidente Cerebrovascular",
    "epoc": "EPOC",
    "irc": "Insuficiencia Renal Crónica",
    "icc": "Insuficiencia Cardíaca Congestiva",
    "iam": "Infarto Agudo al Miocardio",
    "itu": "Infección del Tracto Urinario",
    "sifilis": "Sífilis",
    "neumonia": "Neumonía"
};

// ============================================================================
// 2. UTILIDADES DE INTERFAZ, RUT, TEMA Y CASILLAS (TICKS)
// ============================================================================
window.quitarTildes = function (texto) {
    return (texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
};

// ============================================================================
// 🔒 MOTOR DE PRIVACIDAD CLÍNICA Y SEUDONIMIZACIÓN (LEY 21.719 / LEY 20.584)
// ============================================================================
const SEMILLA_CLINICA_HEP = "HEP_FarmaPerfil_v4_2026_ BioSec";

window.cifrarDatoSensible = function (textoPlano) {
    if (!textoPlano) return "";
    const limpio = String(textoPlano).trim().toUpperCase();
    let xored = "";
    for (let i = 0; i < limpio.length; i++) {
        const charCode = limpio.charCodeAt(i) ^ SEMILLA_CLINICA_HEP.charCodeAt(i % SEMILLA_CLINICA_HEP.length);
        xored += String.fromCharCode(charCode);
    }
    return "ENCv4_" + btoa(encodeURIComponent(xored)).split("").reverse().join("");
};

window.descifrarDatoSensible = function (textoCifrado) {
    if (!textoCifrado) return "";
    const str = String(textoCifrado).trim();
    // Compatibilidad retroactiva: si viene en texto plano de versiones anteriores, devolverlo directo
    if (!str.startsWith("ENCv4_")) return str;
    try {
        const base64Normal = str.replace("ENCv4_", "").split("").reverse().join("");
        const xored = decodeURIComponent(atob(base64Normal));
        let original = "";
        for (let i = 0; i < xored.length; i++) {
            const charCode = xored.charCodeAt(i) ^ SEMILLA_CLINICA_HEP.charCodeAt(i % SEMILLA_CLINICA_HEP.length);
            original += String.fromCharCode(charCode);
        }
        return original;
    } catch (e) {
        return "";
    }
};

window.generarHashClinico = function (rutTexto) {
    if (!rutTexto) return "";
    const limpio = String(rutTexto).replace(/[^0-9kK]/g, "").toUpperCase();
    if (!limpio) return "";
    let hash1 = 5381;
    let hash2 = 52711;
    for (let i = 0; i < limpio.length; i++) {
        const char = limpio.charCodeAt(i);
        hash1 = (hash1 * 33) ^ char;
        hash2 = (hash2 * 33) ^ (char + i);
    }
    return "HSH_" + (hash1 >>> 0).toString(16).toUpperCase() + (hash2 >>> 0).toString(16).toUpperCase();
};

// Llave Maestra del Paciente: Prioriza N° de Ficha Clínica; si no existe, usa Hash del RUT o ID de cama
window.obtenerLlaveMaestraPaciente = function () {
    const ficha = document.getElementById("ficha")?.value.trim().replace(/[^a-zA-Z0-9]/g, "");
    if (ficha) return `FICHA_${ficha}`;
    const rut = document.getElementById("rut")?.value.trim();
    if (rut) return window.generarHashClinico(rut);
    const serv = (document.getElementById("servicio")?.value || "sin").toLowerCase().replace(/\s+/g, "_");
    const cam = (document.getElementById("cama")?.value || "sincama").toLowerCase().replace(/\s+/g, "_");
    return `${serv}_${cam}`;
};

window.toggleTheme = function () {
    const isLight = document.body.classList.toggle("light-theme");
    const icon = document.getElementById("theme-icon");
    if (icon) icon.textContent = isLight ? "dark_mode" : "light_mode";
    localStorage.setItem("themePreference", isLight ? "light" : "dark");

    const themeMsg = { tema: isLight ? 'light' : 'dark' };
    const iframeCalc = document.getElementById('iframeCalculadora');
    if (iframeCalc && iframeCalc.contentWindow) iframeCalc.contentWindow.postMessage(themeMsg, '*');
    const iframeDesp = document.getElementById('iframeDespacho');
    if (iframeDesp && iframeDesp.contentWindow) iframeDesp.contentWindow.postMessage(themeMsg, '*');
};

window.validarRut = function (input) {
    if (!input) return;
    let valor = input.value.replace(/[^0-9kK]/g, '').toUpperCase();
    if (valor.length < 2) {
        input.classList.remove("input-warning");
        return;
    }
    let cuerpo = valor.slice(0, -1);
    let dv = valor.slice(-1);
    input.value = cuerpo + "-" + dv;

    let suma = 0; let multiplo = 2;
    for (let i = 1; i <= cuerpo.length; i++) {
        let index = multiplo * valor.charAt(cuerpo.length - i);
        suma = suma + index;
        if (multiplo < 7) { multiplo = multiplo + 1; } else { multiplo = 2; }
    }
    let dvEsperado = 11 - (suma % 11);
    dvEsperado = (dvEsperado == 10) ? "K" : (dvEsperado == 11) ? "0" : dvEsperado.toString();

    if (dv !== dvEsperado) {
        input.classList.add("input-warning");
    } else {
        input.classList.remove("input-warning");
    }
};

window.toggleTick = function (btn) {
    const input = btn.previousElementSibling;
    if (!input || !input.value.trim()) return;

    if (btn.classList.contains("ticked")) {
        btn.classList.remove("ticked");
        delete input.dataset.manual;
    } else {
        btn.classList.add("ticked");
        input.dataset.manual = "true";
    }
    input.dispatchEvent(new Event("change", { bubbles: true }));
};

window.syncCheckUI = function (input) {
    if (!input) return;
    const btn = input.nextElementSibling;
    const valUpper = input.value.replace("✓", "").trim().toUpperCase();

    if (valUpper === "S/I" || valUpper === "-") {
        input.dataset.omitidoConciliacion = "true";
        input.dataset.manual = "true";
        input.style.color = valUpper === "S/I" ? "var(--accent-red)" : "var(--text-muted)";
        input.style.fontWeight = "800";
        if (btn && btn.classList.contains("btn-check")) btn.classList.remove("ticked");
        return;
    }

    if (btn && btn.classList.contains("btn-check")) {
        if (input.value.includes("✓")) {
            btn.classList.add("ticked");
            input.dataset.manual = "true";
            input.value = input.value.replace("✓", "").trim();
        } else if (input.value.trim() === "") {
            btn.classList.remove("ticked");
            if (input.dataset.omitidoConciliacion !== "true") {
                delete input.dataset.manual;
            }
        }
    }
};

window.mostrarToastFarmacia = function (mensaje, titulo) {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.style.cssText = "position: fixed; bottom: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px;";
        document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.style.cssText = "background: rgba(30, 136, 229, 0.95); color: white; padding: 12px 20px; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.3); font-size: 13px; font-weight: bold; opacity: 0; transform: translateY(20px); transition: all 0.3s ease; display: flex; flex-direction: column; gap: 4px; min-width: 250px;";
    toast.innerHTML = `<div style="font-size: 11px; text-transform: uppercase; opacity: 0.8; letter-spacing: 0.5px;">${titulo}</div><div>${mensaje}</div>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = "1"; toast.style.transform = "translateY(0)"; }, 10);
    setTimeout(() => { toast.style.opacity = "0"; toast.style.transform = "translateY(20px)"; setTimeout(() => toast.remove(), 300); }, 6000);
};

// ============================================================================
// 📅 MOTOR DE DÍAS INFINITOS (DÍA 11+) Y VENTANA IMPRESA DE 10 DÍAS
// ============================================================================
window.obtenerTotalColumnasDia = function () {
    return document.querySelectorAll(".header-fecha").length || 10;
};

window.deslizarGrillaAlFinal = function () {
    const wrapper = document.getElementById("contenedor-scroll-grilla");
    if (wrapper) {
        setTimeout(() => { wrapper.scrollLeft = wrapper.scrollWidth; }, 40);
    }
};

window.actualizarBotonMasDias = function () {
    document.querySelectorAll(".btn-agregar-columna-dia").forEach(b => b.remove());
    const thsSuperiores = document.querySelectorAll("table.med-grid thead tr:nth-child(1) th");
    if (thsSuperiores.length === 0) return;
    const ultimoThSuperior = thsSuperiores[thsSuperiores.length - 1];
    if (!ultimoThSuperior) return;

    ultimoThSuperior.style.position = "relative";
    const totalActual = window.obtenerTotalColumnasDia();

    const btnMas = document.createElement("button");
    btnMas.type = "button";
    btnMas.className = "btn-agregar-columna-dia";
    btnMas.tabIndex = -1;
    btnMas.title = `Agregar columna para Día ${totalActual + 1}`;
    btnMas.textContent = "+";
    btnMas.onclick = function (e) {
        e.stopPropagation();
        window.agregarNuevaColumnaDia(false);
    };
    ultimoThSuperior.appendChild(btnMas);
};

window.agregarNuevaColumnaDia = function (abrirConciliacionInmediata = false) {
    const tabla = document.querySelector("table.med-grid");
    if (!tabla) return;

    const nuevoColIndex = window.obtenerTotalColumnasDia();
    const colgroup = tabla.querySelector("colgroup");
    const trHead1 = tabla.querySelector("thead tr:nth-child(1)");
    const trHead2 = tabla.querySelector("thead tr:nth-child(2)");
    const filasBody = tabla.querySelectorAll("#grillaFila tr");

    // 1. Agregar <col>
    if (colgroup) {
        const nuevaCol = document.createElement("col");
        nuevaCol.style.width = "5.2%";
        nuevaCol.className = "col-dia-extra";
        colgroup.appendChild(nuevaCol);
    }

    // 2. Agregar cabecera "Fecha" uniforme en fila 1
    if (trHead1) {
        const th1 = document.createElement("th");
        th1.className = "dark-th th-dia-extra";
        th1.textContent = "Fecha";
        trHead1.appendChild(th1);
    }

    // 3. Agregar input de fecha + botón ▶ en fila 2
    if (trHead2) {
        const th2 = document.createElement("th");
        th2.className = "th-fecha-extra";
        th2.style.cssText = "padding: 0; position: relative;";
        th2.innerHTML = `<input type="text" class="header-fecha" tabindex="-1" autocomplete="off"><button class="btn-nuevo-dia" tabindex="-1" onclick="window.iniciarNuevoDiaWeb(${nuevoColIndex})" title="Iniciar Día ${nuevoColIndex + 1}">▶</button>`;
        const inpFecha = th2.querySelector(".header-fecha");
        if (inpFecha) {
            inpFecha.addEventListener("input", window.programarAutoguardado);
            inpFecha.addEventListener("change", window.programarAutoguardado);
        }
        trHead2.appendChild(th2);
    }

    // 4. Agregar celda de día en cada una de las 26 filas de medicamentos
    filasBody.forEach(fila => {
        const td = document.createElement("td");
        td.className = "cell-day td-dia-extra";
        td.innerHTML = `<input type="text" autocomplete="off" oninput="this.dataset.manual='true'; window.syncCheckUI(this)"><button type="button" class="btn-check" tabindex="-1" onclick="window.toggleTick(this)" title="Marcar como enviado"><span class="material-icons-round">check</span></button>`;
        fila.appendChild(td);
    });

    window.actualizarBotonMasDias();
    window.deslizarGrillaAlFinal();

    if (abrirConciliacionInmediata) {
        window.iniciarNuevoDiaWeb(nuevoColIndex);
    }
};

window.asegurarCantidadColumnasDia = function (cantidadRequerida) {
    const meta = Math.max(10, cantidadRequerida || 10);
    while (window.obtenerTotalColumnasDia() < meta) {
        window.agregarNuevaColumnaDia(false);
    }
    window.actualizarBotonMasDias();
};

window.resetearColumnasDiaA10 = function () {
    document.querySelectorAll(".col-dia-extra, .th-dia-extra, .th-fecha-extra, .td-dia-extra").forEach(el => el.remove());
    window.actualizarBotonMasDias();
    const wrapper = document.getElementById("contenedor-scroll-grilla");
    if (wrapper) wrapper.scrollLeft = 0;
};

// Antes de imprimir: si hay más de 10 columnas, muestra solo la ventana de los últimos 10 días activos para que la hoja impresa sea 100% idéntica
window.scrollPrevioImpresion = 0;

window.addEventListener("beforeprint", function () {
    // 1. Guardar posición del scroll horizontal y ponerlo en 0 para que Chrome no corte la tabla en el papel
    const wrapper = document.getElementById("contenedor-scroll-grilla");
    if (wrapper) {
        window.scrollPrevioImpresion = wrapper.scrollLeft;
        wrapper.scrollLeft = 0;
    }

    // 2. Ajustar colspan de la cabecera superior (de 3 a 2 porque "Dosis" se oculta al imprimir)
    const thDias = document.querySelector(".med-grid thead tr:nth-child(1) th:nth-child(2)");
    if (thDias) thDias.setAttribute("colspan", "2");

    // 3. Si hay más de 10 columnas digitales, mostrar en el papel solo la ventana de los últimos 10 días activos
    const headers = Array.from(document.querySelectorAll(".header-fecha"));
    const totalCols = headers.length;
    if (totalCols <= 10) return;

    let ultimaColConDatos = 9;
    headers.forEach((h, idx) => {
        if (h.value.trim() !== "") ultimaColConDatos = idx;
    });
    document.querySelectorAll("#grillaFila tr").forEach(fila => {
        const inputs = fila.querySelectorAll("input");
        for (let d = 10; d < totalCols; d++) {
            if (inputs[5 + d] && inputs[5 + d].value.trim() !== "") {
                if (d > ultimaColConDatos) ultimaColConDatos = d;
            }
        }
    });

    const finVentana = Math.max(9, ultimaColConDatos);
    const inicioVentana = finVentana - 9; // Exactamente 10 columnas visibles en el papel

    const tabla = document.querySelector("table.med-grid");
    if (!tabla) return;
    const cols = tabla.querySelectorAll("colgroup col");
    const thsFila1 = tabla.querySelectorAll("thead tr:nth-child(1) th");
    const thsFila2 = tabla.querySelectorAll("thead tr:nth-child(2) th");
    const filas = tabla.querySelectorAll("#grillaFila tr");

    for (let d = 0; d < totalCols; d++) {
        if (d < inicioVentana || d > finVentana) {
            if (cols[5 + d]) cols[5 + d].classList.add("ocultar-en-impresion-10dias");
            if (thsFila1[3 + d]) thsFila1[3 + d].classList.add("ocultar-en-impresion-10dias");
            if (thsFila2[5 + d]) thsFila2[5 + d].classList.add("ocultar-en-impresion-10dias");
            filas.forEach(f => {
                if (f.children[5 + d]) f.children[5 + d].classList.add("ocultar-en-impresion-10dias");
            });
        }
    }
});

window.addEventListener("afterprint", function () {
    const thDias = document.querySelector(".med-grid thead tr:nth-child(1) th:nth-child(2)");
    if (thDias) thDias.setAttribute("colspan", "3");

    document.querySelectorAll(".ocultar-en-impresion-10dias").forEach(el => el.classList.remove("ocultar-en-impresion-10dias"));

    const wrapper = document.getElementById("contenedor-scroll-grilla");
    if (wrapper) wrapper.scrollLeft = window.scrollPrevioImpresion || 0;
});

setTimeout(() => window.actualizarBotonMasDias(), 300);

// ============================================================================
// 3. AUTENTICACIÓN, REGISTRO Y CONFIGURACIÓN MAESTRA (FIRESTORE)
// ============================================================================
window.LISTA_SERVICIOS_BASE = ["MEDICINA", "CIRUGIA", "UCI", "UTI", "UCM", "UCE", "MATERNIDAD", "PEDIATRIA", "PENSIONADO", "URGENCIA ADULTO HOSPITALIZADO"];

window.toggleServiciosRegistroQF = function (rolElegido) {
    const cont = document.getElementById("contenedorRegServiciosQF");
    const lista = document.getElementById("listaCheckboxesRegQF");
    if (!cont || !lista) return;

    if (rolElegido === "Químico Farmacéutico") {
        const servicios = (window.datosGlobales?.servicios?.length > 0) ? window.datosGlobales.servicios : window.LISTA_SERVICIOS_BASE;
        lista.innerHTML = servicios.map(s => `
            <label style="display:flex; align-items:center; gap:5px; cursor:pointer; color:var(--text-main);">
                <input type="checkbox" class="chk-reg-srv-qf" value="${s.toUpperCase()}" checked style="width:14px; height:14px;">
                <span>${s}</span>
            </label>
        `).join("");
        cont.style.display = "block";
    } else {
        cont.style.display = "none";
    }
};

window.prepararPanelTurnoQF = function (datosUsuario) {
    const panelQF = document.getElementById("panelTurnoServiciosQF");
    const lista = document.getElementById("listaCheckboxesTurnoQF");
    if (!panelQF || !lista) return;

    if (datosUsuario && datosUsuario.rol === "Químico Farmacéutico") {
        const servicios = (window.datosGlobales?.servicios?.length > 0) ? window.datosGlobales.servicios : window.LISTA_SERVICIOS_BASE;
        const asignadosPrevios = (datosUsuario.serviciosAsignados || servicios).map(s => s.toUpperCase());
        lista.innerHTML = servicios.map(s => {
            const checked = asignadosPrevios.includes(s.toUpperCase()) ? "checked" : "";
            return `
                <label style="display:flex; align-items:center; gap:5px; cursor:pointer; color:var(--text-main);">
                    <input type="checkbox" class="chk-turno-srv-qf" value="${s.toUpperCase()}" ${checked} style="width:14px; height:14px;">
                    <span>${s}</span>
                </label>
            `;
        }).join("");
        panelQF.style.display = "block";
    } else {
        panelQF.style.display = "none";
    }
};

window.marcarTodosServiciosQF = function () {
    const checks = Array.from(document.querySelectorAll(".chk-turno-srv-qf"));
    const todosMarcados = checks.every(c => c.checked);
    checks.forEach(c => c.checked = !todosMarcados);
};

window.intentarLogin = async function () {
    const rutInput = document.getElementById("loginRut").value.trim().toUpperCase();
    const pinInput = document.getElementById("loginPin").value.trim();
    const errorDiv = document.getElementById("loginError");
    const btn = document.getElementById("btnIngresar");

    if (!rutInput || !pinInput) {
        errorDiv.innerText = "⚠️ Por favor, complete su RUT y PIN.";
        errorDiv.style.display = "block";
        return;
    }

    btn.innerText = "VERIFICANDO EN LA NUBE...";
    btn.disabled = true;
    errorDiv.style.display = "none";

    try {
        const referenciaUsuario = doc(window.db, "usuarios", rutInput);
        const docSnap = await getDoc(referenciaUsuario);

        if (docSnap.exists()) {
            const datosUsuario = docSnap.data();
            if (String(datosUsuario.pin).trim() === pinInput) {
                sessionStorage.setItem("FarmaPerfil_Sesion", JSON.stringify(datosUsuario));
                document.getElementById("loginStepCredentials").style.display = "none";
                document.getElementById("welcomeUserName").innerText = `¡HOLA, ${datosUsuario.nombre}!`;
                window.prepararPanelTurnoQF(datosUsuario);
                document.getElementById("loginStepService").style.display = "block";
            } else {
                errorDiv.innerText = "❌ PIN de Seguridad incorrecto.";
                errorDiv.style.display = "block";
                btn.innerText = "INGRESAR AL SISTEMA";
                btn.disabled = false;
            }
        } else {
            errorDiv.innerText = "❌ Usuario no encontrado en la base de datos.";
            errorDiv.style.display = "block";
            btn.innerText = "INGRESAR AL SISTEMA";
            btn.disabled = false;
        }
    } catch (error) {
        console.error("Error crítico en login:", error);
        errorDiv.innerText = "❌ Error de conexión con los servidores de Google.";
        errorDiv.style.display = "block";
        btn.innerText = "INGRESAR AL SISTEMA";
        btn.disabled = false;
    }
};

window.mostrarRegistro = function () {
    document.getElementById("loginStepCredentials").style.display = "none";
    document.getElementById("loginStepRegister").style.display = "block";
    document.getElementById("regError").style.display = "none";
};

window.ocultarRegistro = function () {
    document.getElementById("loginStepRegister").style.display = "none";
    document.getElementById("loginStepCredentials").style.display = "block";
    document.getElementById("loginError").style.display = "none";
    document.getElementById("regNombre").value = "";
    document.getElementById("regRut").value = "";
    document.getElementById("regRol").value = "";
    document.getElementById("regPin").value = "";
    const contQF = document.getElementById("contenedorRegServiciosQF");
    if (contQF) contQF.style.display = "none";
};

window.olvidePin = function () {
    alert("🔒 SEGURIDAD CLÍNICA\n\nPor protocolos de seguridad, las contraseñas no pueden ser recuperadas de forma automática.\n\nSi olvidó su PIN de 4 dígitos, por favor contacte al Administrador del Sistema para verificar su identidad.");
};

window.ejecutarRegistro = async function () {
    const nombre = document.getElementById("regNombre").value.trim().toUpperCase();
    const rut = document.getElementById("regRut").value.trim().toUpperCase();
    const rol = document.getElementById("regRol").value;
    const pin = document.getElementById("regPin").value.trim();
    const errorDiv = document.getElementById("regError");
    const btn = document.getElementById("btnRegistrar");

    if (!nombre || !rut || !rol || !pin) {
        errorDiv.innerText = "⚠️ Por favor, complete todos los campos.";
        errorDiv.style.display = "block";
        return;
    }
    if (pin.length !== 4) {
        errorDiv.innerText = "⚠️ El PIN debe tener exactamente 4 números.";
        errorDiv.style.display = "block";
        return;
    }
    if (rut.length < 8 || !rut.includes("-")) {
        errorDiv.innerText = "⚠️ Ingrese un RUT válido con guion.";
        errorDiv.style.display = "block";
        return;
    }

    let serviciosAsignados = [];
    if (rol === "Químico Farmacéutico") {
        serviciosAsignados = Array.from(document.querySelectorAll(".chk-reg-srv-qf:checked")).map(c => c.value);
        if (serviciosAsignados.length === 0) {
            errorDiv.innerText = "⚠️ Seleccione al menos un servicio a su cargo.";
            errorDiv.style.display = "block";
            return;
        }
    }

    errorDiv.style.display = "none";
    btn.innerText = "REGISTRANDO...";
    btn.disabled = true;

    try {
        const refUser = doc(window.db, "usuarios", rut);
        const snap = await getDoc(refUser);
        if (snap.exists()) {
            errorDiv.innerText = "⚠️ Este RUT ya tiene una cuenta registrada.";
            errorDiv.style.display = "block";
            btn.innerText = "CREAR CUENTA";
            btn.disabled = false;
            return;
        }
        await setDoc(refUser, { nombre, rut, rol, pin, serviciosAsignados, fechaCreacion: new Date().toISOString() });
        alert("✅ Cuenta creada exitosamente.");
        window.ocultarRegistro();
        document.getElementById("loginRut").value = rut;
        document.getElementById("loginPin").focus();
    } catch (e) {
        errorDiv.innerText = "❌ Error al registrar en la nube.";
        errorDiv.style.display = "block";
    }
    btn.innerText = "CREAR CUENTA";
    btn.disabled = false;
};

window.cerrarSesion = function () {
    if (typeof window.validarSalidaSegura === "function" && !window.validarSalidaSegura()) return;
    sessionStorage.removeItem("FarmaPerfil_Sesion");
    document.getElementById("loginRut").value = "";
    document.getElementById("loginPin").value = "";
    document.getElementById("btnIngresar").innerText = "INGRESAR AL SISTEMA";
    document.getElementById("btnIngresar").disabled = false;

    document.getElementById("loginStepService").style.display = "none";
    document.getElementById("loginStepCredentials").style.display = "block";

    const overlay = document.getElementById("loginOverlay");
    overlay.style.display = "flex";
    setTimeout(() => { overlay.style.opacity = "1"; document.getElementById("loginRut").focus(); }, 50);
};

window.volverAlMenuPrincipal = function () {
    if (typeof window.validarSalidaSegura === "function" && !window.validarSalidaSegura()) return;
    window.resetearColumnasDiaA10();
    window.limpiarFormularioPerfil();
    document.body.classList.remove("modo-historico");
    window.isModoHistorico = false;
    const status = document.getElementById("statusGuardado");
    if (status) status.innerHTML = `<span class="material-icons-round" style="font-size: 18px;">cloud_done</span> <span>Nube actualizada</span>`;
    window.cargarDashboardBienvenida();
    const overlay = document.querySelector(".login-overlay");
    if (overlay) { overlay.style.display = "flex"; setTimeout(() => overlay.style.opacity = "1", 10); }
};

window.cargarListasMaestras = async function () {
    try {
        const docListas = await getDoc(doc(window.db, "config_maestra", "listas_desplegables"));
        const docCatalogo = await getDoc(doc(window.db, "config_maestra", "catalogo_cdss"));

        if (docListas.exists()) {
            const datos = docListas.data();
            window.datosGlobales = {
                nombres: datos.nombresMedicamentos || [],
                vias: datos.vias || [],
                dosis: datos.dosisSugeridas || [],
                posologias: datos.posologias || [],
                alergias: datos.alergias || [],
                servicios: datos.servicios || [],
                camas: datos.camas || [],
                protocoloBIC: datos.protocoloBIC || []
            };

            const loginSelect = document.getElementById("loginServicioSelect");
            const selectServicio = document.getElementById("servicio");

            if (window.datosGlobales.servicios.length > 0) {
                if (loginSelect) loginSelect.innerHTML = '<option value="" disabled selected hidden>Seleccione Servicio...</option>';
                if (selectServicio) selectServicio.innerHTML = '<option value="" disabled selected hidden>Seleccione...</option>';
                window.datosGlobales.servicios.sort().forEach(s => {
                    if (loginSelect) loginSelect.appendChild(new Option(s, s));
                    if (selectServicio) selectServicio.appendChild(new Option(s, s));
                });
            }

            const dlCamas = document.getElementById("listaCamas");
            if (dlCamas && window.datosGlobales.camas.length > 0) {
                dlCamas.innerHTML = "";
                window.datosGlobales.camas.forEach(c => dlCamas.appendChild(new Option(c, c)));
            }
        }

        if (docCatalogo.exists()) {
            window.datosGlobales.catalogo = docCatalogo.data().farmacos || [];
        }

        const docMedicos = await getDoc(doc(window.db, "config_maestra", "equipo_medico"));
        if (docMedicos.exists()) {
            window.medicosData = docMedicos.data().medicos || [];
            const dlMedicos = document.getElementById("medicosList");
            if (dlMedicos) {
                dlMedicos.innerHTML = "";
                window.medicosData.forEach(m => dlMedicos.appendChild(new Option(m.nombre, m.nombre)));
            }
        }

        const docInteracciones = await getDoc(doc(window.db, "config_maestra", "matriz_interacciones"));
        if (docInteracciones.exists()) {
            window.datosGlobales.matrizInteracciones = docInteracciones.data().interacciones || [];
        }

        console.log("✅ Configuración maestra y CDSS sincronizados desde Firestore.");
    } catch (error) {
        console.error("❌ Error descargando configuración maestra:", error);
    }
};

window.cargarDashboardBienvenida = async function () {
    try {
        const docAvisos = await getDoc(doc(window.db, "config_maestra", "pizarra_avisos"));
        let htmlAvisos = "";

        if (docAvisos.exists() && docAvisos.data().mensajes) {
            docAvisos.data().mensajes.forEach(m => {
                let esPeligro = m.includes("⚠️") || m.includes("❌") || m.includes("🚨") || m.toLowerCase().includes("quiebre") || m.toLowerCase().includes("urgente");
                let color = esPeligro ? "var(--accent-red)" : "var(--accent-blue)";
                let bg = esPeligro ? "rgba(255,82,82,0.1)" : "rgba(64,196,255,0.1)";
                let icon = esPeligro ? "warning" : "info";
                let textoLimpio = m.replace(/⚠️|❌|🚨|✅|💡/g, '').trim();

                htmlAvisos += `
                <div style="background: var(--panel-bg); border: 1px solid var(--glass-border); border-left: 5px solid ${color}; padding: 15px; border-radius: 12px; display: flex; gap: 12px; align-items: flex-start; box-shadow: 0 8px 20px rgba(0,0,0,0.15);">
                    <span class="material-icons-round" style="color: ${color}; font-size: 24px; background: ${bg}; padding: 6px; border-radius: 8px;">${icon}</span>
                    <div style="font-size: 13px; color: var(--text-main); line-height: 1.5; font-weight: 500; margin-top: 3px;">${textoLimpio}</div>
                </div>`;
            });
        } else {
            htmlAvisos = `<div style="color: var(--text-muted); font-size: 13px; text-align: center; margin-top: 20px;">No hay avisos activos en Farmacia.</div>`;
        }
        const divAvisos = document.getElementById("lista-avisos");
        if (divAvisos) divAvisos.innerHTML = htmlAvisos;

        // Radar de ocupación en vivo desde camas_activas
        const snapCamas = await getDocs(collection(window.db, "camas_activas"));
        const conteoPorServicio = {};
        snapCamas.forEach(docSnap => {
            const d = docSnap.data();
            if (d && d.nombre && d.nombre.trim() !== "" && d.servicio) {
                const srv = d.servicio.toUpperCase();
                conteoPorServicio[srv] = (conteoPorServicio[srv] || 0) + 1;
            }
        });

        let htmlCenso = "";
        const serviciosRadar = ["MEDICINA", "CIRUGIA", "UCI", "UTI", "UCM", "UCE", "MATERNIDAD", "PEDIATRIA", "PENSIONADO"];
        serviciosRadar.forEach(srv => {
            const conf = mapaCamasHospital[srv.toLowerCase()];
            const max = conf ? (conf.fin - conf.inicio + 1) : 40;
            const ocupadas = conteoPorServicio[srv] || 0;
            const porcentaje = max > 0 ? Math.round((ocupadas / max) * 100) : 0;
            const colorBarra = porcentaje >= 90 ? "var(--accent-red)" : (porcentaje >= 70 ? "#ff9800" : "var(--accent-green)");

            htmlCenso += `
            <div style="background: var(--panel-bg); padding: 12px 15px; border-radius: 12px; border: 1px solid var(--glass-border); box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
                <div style="display: flex; justify-content: space-between; font-size: 12px; font-weight: 900; color: var(--text-main); margin-bottom: 8px; letter-spacing: 0.5px;">
                    <span>${srv}</span>
                    <span style="color: ${colorBarra}; background: rgba(255,255,255,0.05); padding: 2px 8px; border-radius: 6px;">${ocupadas} / ${max}</span>
                </div>
                <div style="width: 100%; background: rgba(0,0,0,0.4); height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="width: ${porcentaje}%; background: ${colorBarra}; height: 100%; border-radius: 4px; transition: width 1s ease-in-out;"></div>
                </div>
            </div>`;
        });
        const divCenso = document.getElementById("lista-mini-censo");
        if (divCenso) divCenso.innerHTML = htmlCenso;

    } catch (error) {
        console.error("❌ Error cargando dashboard:", error);
    }
};

// ============================================================================
// 4. NAVEGACIÓN DE SERVICIOS, CAMAS Y LECTURA/ESCRITURA FIRESTORE
// ============================================================================
window.actualizarDropdownCamas = function (idServicio, idCama) {
    const selectServicio = document.getElementById(idServicio);
    const selectCama = document.getElementById(idCama);
    if (!selectServicio || !selectCama) return;

    const servicioElegido = selectServicio.value;
    selectCama.innerHTML = "";

    if (!servicioElegido) {
        selectCama.appendChild(new Option("Seleccione Servicio...", ""));
        return;
    }

    let servicioNormalizado = window.quitarTildes(servicioElegido.toLowerCase());
    const config = mapaCamasHospital[servicioNormalizado];

    if (config) {
        if (config.personalizado) {
            config.personalizado.forEach(camaNombre => {
                selectCama.appendChild(new Option(camaNombre, camaNombre));
            });
        } else {
            for (let c = config.inicio; c <= config.fin; c++) {
                selectCama.appendChild(new Option(`Cama ${c}`, `Cama ${c}`));
            }
        }
    } else {
        for (let c = 1; c <= 40; c++) {
            selectCama.appendChild(new Option(`Cama ${c}`, `Cama ${c}`));
        }
    }
};

window.comenzarTurnoWeb = function () {
    const servicioSeleccionado = document.getElementById("loginServicioSelect").value;
    if (!servicioSeleccionado) { alert("Por favor seleccione un servicio."); return; }

    const selectPrincipal = document.getElementById("servicio");
    if (selectPrincipal && window.datosGlobales && window.datosGlobales.servicios) {
        selectPrincipal.innerHTML = '<option value="" disabled hidden>Seleccione...</option>';
        window.datosGlobales.servicios.sort().forEach(s => selectPrincipal.appendChild(new Option(s, s)));
    }
    selectPrincipal.value = servicioSeleccionado;

    window.actualizarDropdownCamas("servicio", "cama");

    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    if (usuario.rol === "Químico Farmacéutico") {
        const marcadosHoy = Array.from(document.querySelectorAll(".chk-turno-srv-qf:checked")).map(c => c.value);
        if (marcadosHoy.length > 0) {
            usuario.serviciosAsignados = marcadosHoy;
            sessionStorage.setItem("FarmaPerfil_Sesion", JSON.stringify(usuario));
            if (usuario.rut) {
                updateDoc(doc(window.db, "usuarios", usuario.rut), { serviciosAsignados: marcadosHoy }).catch(() => { });
            }
        }
    }

    const overlay = document.getElementById("loginOverlay");
    overlay.style.opacity = "0";
    setTimeout(() => { overlay.style.display = "none"; }, 500);

    if (usuario.nombre) document.getElementById("displayUserName").innerText = usuario.nombre;
    if (usuario.rol) document.getElementById("displayUserRole").innerText = usuario.rol;

    window.iniciarRadarVisacionTiempoReal();
    window.cargarTratamientoPacienteCama();
};

window.cambiarServicioUI = function () {
    if (typeof window.validarSalidaSegura === "function" && !window.validarSalidaSegura()) {
        if (window.servicioActivoSeguro) document.getElementById("servicio").value = window.servicioActivoSeguro;
        return;
    }
    window.servicioActivoSeguro = document.getElementById("servicio").value;
    window.actualizarDropdownCamas("servicio", "cama");
    window.cargarTratamientoPacienteCama();
};

window.cambiarCamaNavegacion = function (direccion) {
    if (typeof window.validarSalidaSegura === "function" && !window.validarSalidaSegura()) return;
    const selectorCama = document.getElementById("cama");
    if (!selectorCama || selectorCama.options.length === 0) return;

    let indiceActual = selectorCama.selectedIndex;
    if (indiceActual === -1) indiceActual = 0;

    let nuevoIndice = indiceActual + direccion;
    if (nuevoIndice >= 0 && nuevoIndice < selectorCama.options.length) {
        selectorCama.selectedIndex = nuevoIndice;
        window.limpiarFormularioPerfil();
        const status = document.getElementById("statusGuardado");
        if (status) {
            status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: var(--accent-blue);">sync</span> <span style="color: var(--accent-blue);">Cargando paciente...</span>`;
        }
        clearTimeout(window.temporizadorNavegacionCama);
        window.temporizadorNavegacionCama = setTimeout(() => {
            window.cargarTratamientoPacienteCama();
        }, 300);
    }
};

window.limpiarFormularioPerfil = function () {
    clearTimeout(window.temporizadorGuardado);
    window.hayCambiosSinGuardar = false;
    window.datosSincronizados = true;
    window.resetearColumnasDiaA10();

    // Devolver siempre el scroll vertical y horizontal al inicio (Fila 1) al cambiar o limpiar cama
    const wrapperGrilla = document.getElementById("contenedor-scroll-grilla");
    if (wrapperGrilla) {
        wrapperGrilla.scrollTop = 0;
        wrapperGrilla.scrollLeft = 0;
    }
    const mainPanel = document.querySelector(".main-content");
    if (mainPanel) {
        mainPanel.scrollTop = 0;
    }
    document.getElementById("rut").value = "";
    document.getElementById("rut").classList.remove("input-warning");
    document.getElementById("paciente").value = "";

    const inpDias = document.getElementById("inputDias");
    if (inpDias) inpDias.value = "1";
    const selHoras = document.getElementById("selectHorasDespacho");
    if (selHoras) {
        selHoras.value = "24";
        selHoras.style.background = "rgba(64, 196, 255, 0.12)";
        selHoras.style.color = "var(--accent-blue)";
        selHoras.style.borderColor = "var(--accent-blue)";
    }
    document.getElementById("peso").value = "";
    document.getElementById("ficha").value = "";
    document.getElementById("genero").value = "";
    document.getElementById("fechaIngreso").value = "";
    document.getElementById("diagnostico").value = "";
    document.getElementById("alergiaPaciente").value = "";

    document.querySelectorAll(".header-fecha").forEach(inp => {
        inp.value = ""; inp.style.background = "transparent"; inp.style.color = "var(--accent-blue)";
    });

    document.querySelectorAll("#grillaFila tr").forEach(fila => {
        const inputs = fila.querySelectorAll("input");
        inputs.forEach(inp => {
            inp.value = "";
            inp.classList.remove("alerta-sobredosis", "alerta-interaccion", "alerta-alergia", "input-warning");
            inp.style.color = "";
            delete inp.dataset.manual;
            delete inp.dataset.pendiente;
            delete inp.dataset.omitidoConciliacion;
            window.syncCheckUI(inp);
        });
        const msg = fila.querySelector(".mensaje-reaccion");
        if (msg) msg.style.display = "none";
    });

    const sidebarSaldos = document.getElementById("sidebar-saldos-content");
    if (sidebarSaldos) {
        sidebarSaldos.innerHTML = `
        <div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 13px; line-height: 1.5;">
          <span class="material-icons-round" style="font-size: 32px; color: var(--glass-border); margin-bottom: 10px;">science</span><br>
          Escriba un fármaco multidosis o líquido oral para monitorear sus saldos en tiempo real.
        </div>`;
    }
    window.medicamentosPendientes = {};
    window.sobredosisValidadas.clear();
    window.interaccionesValidadas.clear();
    window.alertasEmitidas.clear();
};

window.cargarTratamientoPacienteCama = async function () {
    if (typeof window.validarSalidaSegura === "function" && !window.validarSalidaSegura()) {
        if (window.camaActivaSegura) document.getElementById("cama").value = window.camaActivaSegura;
        return;
    }

    const servicio = document.getElementById("servicio").value;
    const cama = document.getElementById("cama").value;
    if (!servicio || !cama) return;

    window.camaActivaSegura = cama;
    window.servicioActivoSeguro = servicio;

    const status = document.getElementById("statusGuardado");
    if (status) status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: var(--accent-blue);">sync</span> <span style="color: var(--accent-blue);">Descargando de Firebase...</span>`;

    window.isCargandoPerfil = true;
    window.limpiarFormularioPerfil();

    try {
        const idCama = `${servicio.toLowerCase()}_${cama.toLowerCase()}`.replace(/\s+/g, '_');
        const docRef = doc(window.db, "camas_activas", idCama);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const res = docSnap.data();
            const rutRecuperado = res.rut_Vault ? window.descifrarDatoSensible(res.rut_Vault) : (res.rut || "");

            document.getElementById("rut").value = rutRecuperado;
            if (rutRecuperado) window.validarRut(document.getElementById("rut"));
            document.getElementById("paciente").value = res.nombre || "";
            document.getElementById("peso").value = res.peso || "";
            document.getElementById("ficha").value = res.ficha || "";
            document.getElementById("fechaIngreso").value = res.fechaIngreso || "";
            document.getElementById("diagnostico").value = res.diagnostico || "";
            document.getElementById("alergiaPaciente").value = res.alergia || "";
            document.getElementById("genero").value = res.genero || "";

            let maxDiasGuardados = res.fechasCabecera ? res.fechasCabecera.length : 10;
            if (res.medicamentos) {
                res.medicamentos.forEach(m => {
                    if (m.dias && m.dias.length > maxDiasGuardados) maxDiasGuardados = m.dias.length;
                });
            }
            window.asegurarCantidadColumnasDia(maxDiasGuardados);

            const inputsFecha = document.querySelectorAll(".header-fecha");
            if (res.fechasCabecera) {
                res.fechasCabecera.forEach((fec, idx) => {
                    if (inputsFecha[idx]) inputsFecha[idx].value = fec;
                });
            }

            const totalCols = window.obtenerTotalColumnasDia();
            const filas = document.querySelectorAll("#grillaFila tr");
            if (res.medicamentos) {
                res.medicamentos.forEach((med, idx) => {
                    if (filas[idx]) {
                        const inputs = filas[idx].querySelectorAll("input");
                        inputs[0].value = med.farmaco || "";
                        inputs[1].value = med.via || "";
                        inputs[2].value = med.dosis || "";
                        inputs[3].value = med.posologia || "";

                        for (let d = 0; d < totalCols; d++) {
                            if (inputs[5 + d] && med.dias && med.dias[d] !== undefined) {
                                inputs[5 + d].value = med.dias[d];
                                window.syncCheckUI(inputs[5 + d]);
                            }
                        }
            if (maxDiasGuardados > 10) window.deslizarGrillaAlFinal();
                        // Evaluar estado visual CDSS sin disparar modal molesto al cargar
                        if (med.farmaco && med.posologia) {
                            window.evaluarCDSSLocal(filas[idx], med.farmaco, med.posologia, "", med.dosis, true);
                        }
                    }
                });
            }
        }

        if (status) status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: var(--accent-green);">cloud_done</span> <span style="color: var(--text-muted);">Nube actualizada</span>`;

        setTimeout(() => {
            let llaveMaestra = window.obtenerLlaveMaestraPaciente();
            let rutLegacy = document.getElementById("rut").value.trim() || idCama;
            const pendientesNube = (docSnap && docSnap.exists() && docSnap.data().medicamentosPendientes) ? docSnap.data().medicamentosPendientes : {};
            const pendientesLocal = JSON.parse(localStorage.getItem("pendientes_" + llaveMaestra)) ||
                JSON.parse(localStorage.getItem("pendientes_" + rutLegacy)) || {};
            window.medicamentosPendientes = { ...pendientesLocal, ...pendientesNube };

            window.actualizarSaldosYSidebar();
            window.escanearInteraccionesGlobales();
            window.escanearAlergias();
            window.escanearRestringidos();

            window.isCargandoPerfil = false;
        }, 200);

    } catch (error) {
        console.error("Error crítico cargando cama:", error);
        if (status) status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: var(--accent-red);">cloud_off</span> <span style="color: var(--accent-red);">Fallo de conexión</span>`;
        window.isCargandoPerfil = false;
    }
};

window.ejecutarGuardadoSilencioso = async function (servicio, cama) {
    if (window.isCargandoPerfil || window.isModoHistorico) return;
    try {
        const rutPlano = document.getElementById("rut").value.trim();
        const fichaClinica = document.getElementById("ficha").value.trim();

        const paciente = {
            cama: cama,
            ficha: fichaClinica,
            idFichaMaestra: window.obtenerLlaveMaestraPaciente(),
            rut_Vault: window.cifrarDatoSensible(rutPlano),
            rut_Hash: window.generarHashClinico(rutPlano),
            nombre: document.getElementById("paciente").value.trim(),
            peso: document.getElementById("peso").value.trim(),
            servicio: servicio,
            genero: document.getElementById("genero") ? document.getElementById("genero").value : "",
            fechaIngreso: document.getElementById("fechaIngreso").value,
            diagnostico: document.getElementById("diagnostico").value.trim(),
            alergia: document.getElementById("alergiaPaciente") ? document.getElementById("alergiaPaciente").value.trim() : "",
            fechasCabecera: [],
            medicamentos: [],
            medicamentosPendientes: window.medicamentosPendientes || {},
            ultimaModificacion: new Date().toISOString()
        };

        document.querySelectorAll(".header-fecha").forEach(inp => paciente.fechasCabecera.push(inp.value));

        document.querySelectorAll("#grillaFila tr").forEach(fila => {
            const inputs = fila.querySelectorAll("input");
            const farmaco = inputs[0].value.trim();
            if (farmaco !== "") {
                const med = {
                    farmaco: farmaco,
                    via: inputs[1].value.trim(),
                    dosis: inputs[2].value.trim(),
                    posologia: inputs[3].value.trim(),
                    dias: []
                };
                const totalCols = window.obtenerTotalColumnasDia();
                for (let i = 0; i < totalCols; i++) {
                    let cellVal = "";
                    if (inputs[5 + i]) {
                        cellVal = inputs[5 + i].value.trim();
                        const btn = inputs[5 + i].nextElementSibling;
                        if (btn && btn.classList.contains("ticked") && cellVal !== "") {
                            cellVal += " ✓";
                        }
                    }
                    med.dias.push(cellVal);
                }
                paciente.medicamentos.push(med);
            }
        });

        const idCama = `${servicio.toLowerCase()}_${cama.toLowerCase()}`.replace(/\s+/g, '_');
        const docRef = doc(window.db, "camas_activas", idCama);
        const pacienteLimpio = JSON.parse(JSON.stringify(paciente));
        await setDoc(docRef, pacienteLimpio);

        window.datosSincronizados = true;
        window.hayCambiosSinGuardar = false;

        const status = document.getElementById("statusGuardado");
        if (status) status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: var(--accent-green);">cloud_done</span> <span style="color: var(--text-muted);">Nube actualizada</span>`;

    } catch (error) {
        console.error("Error guardando paciente:", error);
        const status = document.getElementById("statusGuardado");
        if (status) status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: var(--accent-red);">cloud_off</span> <span style="color: var(--accent-red);">Error al guardar</span>`;
    }
};

window.programarAutoguardado = function () {
    if (window.isModoHistorico || window.isCargandoPerfil) return;

    const servicio = document.getElementById("servicio").value;
    const cama = document.getElementById("cama").value;
    if (!servicio || !cama) return;

    window.datosSincronizados = false;
    window.hayCambiosSinGuardar = true;

    const status = document.getElementById("statusGuardado");
    if (status) {
        status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: var(--accent-blue);">cloud_sync</span> <span style="color: var(--accent-blue);">Guardando...</span>`;
    }

    clearTimeout(window.temporizadorGuardado);
    window.temporizadorGuardado = setTimeout(() => {
        window.ejecutarGuardadoSilencioso(servicio, cama);
    }, 1200);
};

window.validarSalidaSegura = function () {
    if (!window.datosSincronizados) {
        const confirmar = confirm("⚠️ ALERTA DE SINCRONIZACIÓN\n\nLos últimos cambios aún se están guardando. ¿Desea salir de todos modos?");
        if (!confirmar) return false;
        window.datosSincronizados = true;
    }
    return true;
};

// ============================================================================
// 5. MOTOR DE AUTOCOMPLETADO INTELIGENTE Y SUGERENCIAS DE DOSIS
// ============================================================================
window.generarOpcionesDosisInteligentes = function (nombreMed, viaActual, opcionesBase) {
    let opciones = [...opcionesBase];
    const medLow = nombreMed.toLowerCase();

    const inhaladores = ["salbutamol", "ipratropio", "budesonida", "formoterol", "fluticasona", "brexotide", "tiotropio", "olodaterol"];
    const esInhalador = inhaladores.some(inh => medLow.includes(inh));
    const esNutricionOSuero = ["fresubin", "ensure", "osmolite", "survimed", "diben", "peptamen", "glucerna", "jevity", "smofkabiven", "smoflipid", "suero", "nacl", "sodio cloruro", "glucosa", "ringer", "sodio bicarbonato 2/3 molar 250 ml"].some(n => medLow.includes(n));
    const esLiquidoOral = Object.keys(DB_LIQUIDOS).some(k => window.quitarTildes(medLow).includes(window.quitarTildes(k.toLowerCase())));
    const esSobre = ["saccharomyces", "rehsal", "polietilenglicol", "banatrol"].some(s => medLow.includes(s));
    const esOftalmico = ["cloramfenicol", "lagrima", "lágrima", "pilocarpina", "proparacaina", "proparacaína", "dorzolamida", "latanoprost", "tobramicina"].some(s => medLow.includes(s));
    const esGotaOral = ["ferroso sulfato 125", "sulfato ferroso 125", "zinc", "tramadol", "vitamina acd", "acd", "biogaia", "risperidona 1 mg/ml"].some(s => medLow.includes(s));
    const esHeparina = medLow.includes("heparina");
    const esInsulina = ["nph", "glargina", "cristalina", "insulina"].some(s => medLow.includes(s));
    const esEnema = medLow.includes("fleet") || medLow.includes("enema");
    const esDFC = /\bdfc\s*[12]?\b/i.test(medLow) || medLow.includes("dosis fija combinada");
    const esPomada = ["nistatina 10", "mometasona", "clotrimazol", "mupirocina", "hidrocortisona 1%", "crema", "pomada", "unguento"].some(s => medLow.includes(s)) || (viaActual && viaActual.toLowerCase() === "top");

    if (esEnema) {
        return ["Aplicar"];
    } else if (esDFC) {
        return ["1 comp", "2 comp", "3 comp", "4 comp", "5 comp"];
    } else if (esGotaOral) {
        opciones = ["5 gotas", "10 gotas", "15 gotas", "20 gotas", "25 gotas", "30 gotas", "40 gotas"];
    } else if (esPomada) {
        opciones = ["Aplicar"];
    } else if (esOftalmico) {
        opciones = ["1 gota", "2 gotas", "3 gotas", "4 gotas"];
    } else if (esSobre) {
        opciones = ["0.5 sobre", "1 sobre", "2 sobres", "3 sobres", "4 sobres"];
    } else if (esLiquidoOral) {
        opciones = ["1 mL", "2 mL", "2.5 mL", "3 mL", "4 mL", "5 mL", "7.5 mL", "10 mL", "15 mL", "20 mL"];
    } else if (esInhalador) {
        const filtradas = opciones.filter(opt => /puff/i.test(opt));
        opciones = filtradas.length > 0 ? filtradas : ["1 puff", "2 puff", "3 puff", "4 puff", "6 puff", "8 puff"];
    } else if (esNutricionOSuero) {
        const filtradas = opciones.filter(opt => /(ml|cc)/i.test(opt));
        if (filtradas.length > 0) opciones = filtradas;
    } else if (esHeparina) {
        opciones = ["2500 UI", "5000 UI", "7500 UI", "10000 UI", "12500 UI", "15000 UI", "20000 UI", "25000 UI"];
    } else if (esInsulina) {
        opciones = ["2 UI", "4 UI", "6 UI", "8 UI", "10 UI", "12 UI", "14 UI", "16 UI", "18 UI", "20 UI", "25 UI", "30 UI"];
    } else {
        const matchBase = medLow.match(/(\d+(?:\.\d+)?)\s*(mcg|mg|g|ui|u|meq)(?:\b|\/|-|$)/i);
        if (matchBase) {
            const baseDosis = parseFloat(matchBase[1]);
            let unidad = matchBase[2].toLowerCase();
            if (unidad === "ui" || unidad === "u") unidad = "UI";
            const multiplicadores = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
            opciones = multiplicadores.map(m => parseFloat((baseDosis * m).toFixed(3)) + " " + unidad);
        }
    }
    if (!opciones.includes("BIC")) opciones.push("BIC");
    return opciones;
};

document.addEventListener("click", function (e) {
    if ((e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") && e.target.hasAttribute("data-lista")) {
        e.target.dispatchEvent(new Event("input", { bubbles: true }));
    }
});

document.addEventListener("input", function (e) {
    if ((e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") && e.target.hasAttribute("data-lista") && window.datosGlobales) {
        window.inputActivo = e.target;
        const listaId = window.inputActivo.getAttribute("data-lista");
        const menuFlotante = document.getElementById("menu-flotante");

        let opciones = window.datosGlobales[listaId] ? [...window.datosGlobales[listaId]] : [];
        let valor = window.inputActivo.value.toLowerCase();

        if (listaId === "alergias") {
            const partes = valor.split(',');
            valor = partes[partes.length - 1].trim();
        }

        if (listaId === "dosis") {
            const fila = window.inputActivo.closest("tr") || window.inputActivo.closest(".item-conciliacion-nuevo");
            if (fila) {
                const nombreMed = fila.querySelector('input[data-lista="nombres"]')?.value || "";
                const viaActual = fila.querySelector('input[data-lista="vias"]')?.value || "";
                opciones = window.generarOpcionesDosisInteligentes(nombreMed, viaActual, opciones);
            }
        }

        const valorSinTildes = window.quitarTildes(valor);
        let opcionesFiltradas = opciones.filter(opt => window.quitarTildes(opt.toLowerCase()).includes(valorSinTildes));

        opcionesFiltradas.sort((a, b) => {
            const strA = window.quitarTildes(a.toLowerCase());
            const strB = window.quitarTildes(b.toLowerCase());
            const empA = strA.startsWith(valorSinTildes);
            const empB = strB.startsWith(valorSinTildes);
            if (empA && !empB) return -1;
            if (!empA && empB) return 1;
            return 0;
        });

        if (opcionesFiltradas.length > 50) opcionesFiltradas = opcionesFiltradas.slice(0, 50);

        menuFlotante.innerHTML = "";
        opcionesFiltradas.forEach((opt, index) => {
            const div = document.createElement("div");
            div.textContent = opt;
            div.onmousedown = function (ev) { ev.preventDefault(); ev.stopPropagation(); window.seleccionarOpcion(opt); };
            div.ontouchstart = function (ev) { ev.preventDefault(); ev.stopPropagation(); window.seleccionarOpcion(opt); };
            div.onmouseover = function () { window.opcionResaltadaIndex = index; window.actualizarResaltado(); };
            menuFlotante.appendChild(div);
        });

        if (opcionesFiltradas.length > 0) {
            const rect = window.inputActivo.getBoundingClientRect();
            const dentroDeModal = window.inputActivo.closest("#modal-conciliacion");

            if (dentroDeModal) {
                if (menuFlotante.parentElement !== document.body) document.body.appendChild(menuFlotante);
                menuFlotante.style.position = "fixed";
                menuFlotante.style.zIndex = "99999999";
                menuFlotante.style.left = rect.left + "px";
                menuFlotante.style.width = Math.max(rect.width, 180) + "px";

                const espacioAbajo = window.innerHeight - rect.bottom;
                if (espacioAbajo < 220) {
                    menuFlotante.style.top = rect.top + "px";
                    menuFlotante.style.transform = "translateY(-100%)";
                } else {
                    menuFlotante.style.top = rect.bottom + "px";
                    menuFlotante.style.transform = "none";
                }
            } else {
                const mainContent = document.querySelector('.main-content');
                if (menuFlotante.parentElement !== mainContent) mainContent.appendChild(menuFlotante);
                const mainRect = mainContent.getBoundingClientRect();
                menuFlotante.style.position = "absolute";
                menuFlotante.style.zIndex = "99999";
                menuFlotante.style.left = (rect.left - mainRect.left + mainContent.scrollLeft) + "px";
                menuFlotante.style.width = rect.width + "px";

                const espacioAbajo = window.innerHeight - rect.bottom;
                if (espacioAbajo < 220) {
                    menuFlotante.style.top = (rect.top - mainRect.top + mainContent.scrollTop) + "px";
                    menuFlotante.style.transform = "translateY(-100%)";
                } else {
                    menuFlotante.style.top = (rect.bottom - mainRect.top + mainContent.scrollTop) + "px";
                    menuFlotante.style.transform = "none";
                }
            }
            menuFlotante.style.display = "block";
            window.opcionResaltadaIndex = -1;
        } else {
            menuFlotante.style.display = "none";
        }
    }
});

// ============================================================================
// AUTOCOMPLETADO DE VÍA DIRECTO DESDE FIRESTORE (catalogo_cdss -> viaPorDefecto)
// ============================================================================
window.autocompletarViaDesdeCatalogo = function (inputNombre) {
    if (!inputNombre) return false;
    const fila = inputNombre.closest("tr") || inputNombre.closest(".item-conciliacion-nuevo");
    if (!fila) return false;

    const inputVia = fila.querySelector('input[data-lista="vias"]');
    if (!inputVia) return false;

    const medBuscado = window.quitarTildes((inputNombre.value || "").trim().toLowerCase());
    if (!medBuscado) return false;

    let viaEncontrada = "";

    // 1. Buscar prioridad absoluta en tu catálogo oficial de Firestore (catalogo_cdss)
    if (window.datosGlobales && Array.isArray(window.datosGlobales.catalogo)) {
        // Primero coincidencia exacta de nombre
        let itemCatalogo = window.datosGlobales.catalogo.find(item =>
            window.quitarTildes((item.medicamento || "").trim().toLowerCase()) === medBuscado
        );

        // Si no es exacta, coincidencia parcial segura
        if (!itemCatalogo) {
            itemCatalogo = window.datosGlobales.catalogo.find(item => {
                const catMed = window.quitarTildes((item.medicamento || "").trim().toLowerCase());
                return catMed && (catMed === medBuscado || medBuscado.includes(catMed) || catMed.includes(medBuscado));
            });
        }

        if (itemCatalogo && itemCatalogo.viaPorDefecto) {
            viaEncontrada = String(itemCatalogo.viaPorDefecto).trim().toUpperCase();
        }
    }

    // 2. Respaldo secundario solo para insumos/fórmulas que no estén en catalogo_cdss (ej. sueros o nutriciones)
    if (!viaEncontrada) {
        if (["salbutamol", "ipratropio", "budesonida", "fluticasona", "brexotide", "tiotropio", "olodaterol"].some(k => medBuscado.includes(k))) {
            viaEncontrada = "INH";
        } else if (["sodio cloruro", "nacl", "glucosa 5%", "glucosa 10%", "ringer", "albumina"].some(k => medBuscado.includes(k))) {
            viaEncontrada = "EV";
        }
    }

    if (viaEncontrada !== "") {
        inputVia.value = viaEncontrada;
        // Forzamos explícitamente a que borre cualquier rastro de negrita y herede el color normal
        inputVia.style.fontWeight = "normal";
        inputVia.style.color = ""; 
        return true;
    }

    return false;
};

window.seleccionarOpcion = function (texto) {
    const menuFlotante = document.getElementById("menu-flotante");
    const inputActual = window.inputActivo;

    if (inputActual.getAttribute("data-lista") === "alergias") {
        let partes = inputActual.value.split(',');
        partes.pop();
        let nuevaAlergia = partes.length > 0 ? " " + texto : texto;
        inputActual.value = [...partes, nuevaAlergia].join(',') + ", ";
    } else {
        inputActual.value = texto;

        // Si seleccionó un medicamento, rellenar automáticamente su vía desde catalogo_cdss
        if (inputActual.getAttribute("data-lista") === "nombres") {
            const seRellenoVia = window.autocompletarViaDesdeCatalogo(inputActual);

            // Si se seleccionó con el mouse y la vía ya quedó lista, saltar el cursor directo a "Dosis"
            const fila = inputActual.closest("tr") || inputActual.closest(".item-conciliacion-nuevo");
            if (fila) {
                const siguienteInput = seRellenoVia
                    ? fila.querySelector('input[data-lista="dosis"]')
                    : fila.querySelector('input[data-lista="vias"]');
                if (siguienteInput) setTimeout(() => siguienteInput.focus(), 40);
            }
        }
    }

    menuFlotante.style.display = "none";
    inputActual.dispatchEvent(new Event("change", { bubbles: true }));
};

window.actualizarResaltado = function () {
    const menuFlotante = document.getElementById("menu-flotante");
    const items = menuFlotante.querySelectorAll("div");
    items.forEach(item => item.classList.remove("opcion-activa"));
    if (window.opcionResaltadaIndex > -1 && items[window.opcionResaltadaIndex]) {
        items[window.opcionResaltadaIndex].classList.add("opcion-activa");
        items[window.opcionResaltadaIndex].scrollIntoView({ block: "nearest" });
    }
};

document.addEventListener("mousedown", function (e) {
    const menuFlotante = document.getElementById("menu-flotante");
    if (menuFlotante && menuFlotante.style.display === "block" && !menuFlotante.contains(e.target) && e.target !== window.inputActivo) {
        menuFlotante.style.display = "none";
    }
});
document.addEventListener("focusin", function (e) {
    const menuFlotante = document.getElementById("menu-flotante");
    if (window.inputActivo && e.target !== window.inputActivo && menuFlotante) {
        menuFlotante.style.display = "none";
    }
});

// ============================================================================
// 6. MOTOR MATEMÁTICO DE CÁLCULO DE UNIDADES Y SALDOS MULTIDOSIS
// ============================================================================
window.limpiarDecimales = function (texto) {
    if (!texto) return "";
    let t = texto.toString().trim();
    if (t.includes('.') && t.includes(',')) t = t.replace(/\./g, '');
    return t.replace(/,/g, '.');
};

window.extraerSoloNumero = function (texto) {
    if (!texto) return 0;
    let m = window.limpiarDecimales(texto).match(/(\d+(\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
};

window.obtenerFactorFrecuenciaFront = function (texto) {
    const t = (texto || "").toLowerCase().replace(/\s/g, '').replace(/hrs/g, 'h').replace(/hr/g, 'h');
    if (t === "carga" || t.includes("porunavez")) return 1;
    if (t.includes("c/dia") || t.includes("1vez") || t.includes("24h")) return 1;
    if (t.includes("72h")) return 0.33;
    if (t.includes("48h")) return 0.5;
    if (t.includes("36h")) return 0.66;
    if (t.includes("18h")) return 1.33;
    if (t.includes("12h") || t.includes("2veces")) return 2;
    if (t.includes("8h") || t.includes("3veces")) return 3;
    if (t.includes("6h") || t.includes("4veces")) return 4;
    if (t.includes("4h") || t.includes("6veces")) return 6;
    if (t.includes("3h") || t.includes("8veces")) return 8;
    if (t.includes("2h") || t.includes("12veces")) return 12;
    if (t === "c/h" || t.includes("1h") || t.includes("cadahora")) return 24;
    return 0;
};

window.extraerSoloMasa = function (texto) {
    if (!texto) return 0;
    let t = window.limpiarDecimales(texto).toLowerCase();
    // Si hay paréntesis secundarios como "Paracetamol 1 g (10 mg/100 mL)", priorizar el texto principal fuera del paréntesis
    let sinParentesis = t.replace(/\([^)]*\)/g, "").trim();
    if (/\d/.test(sinParentesis)) {
        t = sinParentesis;
    }
    t = t.replace(/\/\s*\d+([.,]\d+)?\s*(ml|cc)/g, "");
    t = t.replace(/\d+([.,]\d+)?\s*(ml|cc)/g, "");
    let matches = t.match(/(\d+(\.\d+)?)/g);
    if (matches && matches.length >= 2 && t.includes("/")) {
        return matches.reduce((acc, val) => acc + parseFloat(val), 0);
    }
    let m = t.match(/(\d+(\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
};

window.extraerConcentracionPro = function (texto) {
    if (!texto) return 0;
    let m = window.limpiarDecimales(texto).toLowerCase().match(/(\d+(\.\d+)?)\s*(ml|cc)/);
    if (m) return parseFloat(m[1]);
    let m2 = window.limpiarDecimales(texto).match(/(\d+(\.\d+)?)/);
    return m2 ? parseFloat(m2[1]) : 0;
};

// Conversor automático de unidades de masa (g <-> mg <-> mcg) según la potencia del fármaco
window.convertirUnidadDosisAlFarmaco = function (nombreMedRaw, dosisRaw, viaRaw = "", posoRaw = "") {
    const medOrig = (nombreMedRaw || "").trim();
    const dosisOrig = (dosisRaw || "").trim();
    if (!medOrig || !dosisOrig) return { convertido: false, valorFinal: dosisOrig };

    const medLow = window.quitarTildes(medOrig.toLowerCase());
    const viaLow = (viaRaw || "").toLowerCase().trim();
    const posoLow = (posoRaw || "").toLowerCase().trim();

    // Excluir tópicos, enemas e inhaladores (no se dosifican por masa directa)
    const esNoConvertible = viaLow === "top" || viaLow === "inh" || viaLow === "oft" ||
        ["crema", "pomada", "unguento", "pasta lassar", "fleet", "enema", "mometasona 0.1", "clotrimazol 1%", "mupirocina", "clobetasol", "hidrocortisona 1%", "nistatina 10", "salbutamol", "ipratropio", "budesonida", "fluticasona", "brexotide", "tiotropio", "olodaterol"].some(k => medLow.includes(k));
    if (esNoConvertible) return { convertido: false, valorFinal: dosisOrig };

    // Aceptar solo dosis de masa puras (ej: "330 mg", "1 g", "1,5 gr", "50 mcg"); ignora mL, gotas, UI, puff, /kg/min, BIC, Aplicar
    const dosisLimpia = window.limpiarDecimales(dosisOrig);
    const matchDosis = dosisLimpia.match(/^(\d+(?:\.\d+)?)\s*(mcg|µg|ug|mg|gr|g)$/i);
    if (!matchDosis) return { convertido: false, valorFinal: dosisOrig };

    const valorDosis = parseFloat(matchDosis[1]);
    if (isNaN(valorDosis) || valorDosis <= 0) return { convertido: false, valorFinal: dosisOrig };

    const normalizarUnidadMasa = (u) => {
        const low = (u || "").toLowerCase();
        if (low === "gr") return "g";
        if (low === "ug" || low === "µg") return "mcg";
        return low;
    };

    const unidadDosis = normalizarUnidadMasa(matchDosis[2]);

    // Extraer unidad de masa principal del medicamento (ignorando paréntesis secundarios como "(10 mg/100 mL)")
    const medSinPar = medLow.replace(/\([^)]*\)/g, " ").trim();
    const fuenteUnidad = /\d/.test(medSinPar) ? medSinPar : medLow;
    const matchMed = fuenteUnidad.match(/(\d+(?:[.,]\d+)?)\s*(mcg|µg|ug|mg|gr|g)(?:\b|\/|-|$)/i);
    if (!matchMed) return { convertido: false, valorFinal: dosisOrig };

    const unidadMed = normalizarUnidadMasa(matchMed[2]);
    if (unidadDosis === unidadMed) {
        return { convertido: false, valorFinal: `${valorDosis} ${unidadDosis}` };
    }

    // Proteger drogas vasoactivas/infusiones en gamas (c/min) donde el motor espera mcg aunque la ampolla esté en mg
    const esInfusionGamas = posoLow.includes("min") || posoLow.includes("gamas") ||
        ["norepinefrina", "epinefrina", "dopamina", "dobutamina", "nitroglicerina", "milrinona", "remifentanilo"].some(v => medLow.includes(v));
    if (esInfusionGamas && unidadDosis === "mcg" && unidadMed === "mg") {
        return { convertido: false, valorFinal: dosisOrig };
    }

    const FACTORES_A_MCG = { mcg: 1, mg: 1000, g: 1000000 };
    const valorConvertido = (valorDosis * FACTORES_A_MCG[unidadDosis]) / FACTORES_A_MCG[unidadMed];
    const valorFormateado = parseFloat(valorConvertido.toFixed(6));

    return {
        convertido: true,
        valorFinal: `${valorFormateado} ${unidadMed}`,
        valorOriginal: `${valorDosis} ${unidadDosis}`,
        unidadOrigen: unidadDosis,
        unidadDestino: unidadMed
    };
};

window.resaltarConversionDosis = function (inputEl, nombreMed, conv) {
    if (!inputEl || !conv || !conv.convertido) return;
    inputEl.title = `Convertido automáticamente desde ${conv.valorOriginal} → ${conv.valorFinal}`;
    const bgPrev = inputEl.style.backgroundColor;
    inputEl.style.transition = "background-color 0.25s ease";
    inputEl.style.backgroundColor = "rgba(0, 230, 118, 0.28)";
    setTimeout(() => { inputEl.style.backgroundColor = bgPrev || ""; }, 1200);

    if (typeof window.mostrarToastFarmacia === "function") {
        window.mostrarToastFarmacia(
            `<b>${nombreMed}</b>: ${conv.valorOriginal} convertido automáticamente a <b>${conv.valorFinal}</b>.`,
            "🔄 Conversión de Unidad"
        );
    }
};

window.calcularDosisFila = function (medTexto, viaTexto, dosisTexto, posoTexto, factorDias, rowId = null) {
    medTexto = (medTexto || "").toLowerCase().trim();
    viaTexto = (viaTexto || "").toLowerCase().trim();
    dosisTexto = (dosisTexto || "").toLowerCase().trim();
    posoTexto = (posoTexto || "").toLowerCase().trim();
    factorDias = parseFloat(factorDias) || 1;

    // Bloqueo por protocolo restringido no autorizado
    if (rowId !== null) {
        let keyEncontrada = Object.keys(PROTOCOLOS_RESTRINGIDOS).find(k => medTexto.includes(k));
        if (keyEncontrada === "olanzapina") {
            const dNum = window.extraerSoloNumero(dosisTexto);
            const fNum = window.obtenerFactorFrecuenciaFront(posoTexto);
            if ((dNum * fNum) <= 10) keyEncontrada = null; // Liberada si es <= 10 mg/día
        }
        if (keyEncontrada) {
            const prot = PROTOCOLOS_RESTRINGIDOS[keyEncontrada];
            const srv = (document.getElementById("servicio").value || "").toLowerCase();
            if (!(prot.especialidad.includes("Psiquiatría") && srv === "uce")) {
                const estado = window.medicamentosPendientes[`${rowId}|${medTexto}`]?.estado;
                if (estado && estado !== "ACEPTADO") return "";
            }
        }
    }

    if (dosisTexto === "bic") {
        let cantidadBaseBIC = 2; // Respaldo por defecto si algún fármaco no está en la lista protocoloBIC
        const medNorm = window.quitarTildes(medTexto.toLowerCase());

        if (window.datosGlobales && Array.isArray(window.datosGlobales.protocoloBIC)) {
            const itemBIC = window.datosGlobales.protocoloBIC.find(item => {
                if (typeof item === "string") {
                    return medNorm.includes(window.quitarTildes(item.split(/[:|-]/)[0].trim().toLowerCase()));
                }
                const nombreItem = window.quitarTildes((item.medicamento || item.farmaco || item.nombre || "").trim().toLowerCase());
                return nombreItem && (nombreItem === medNorm || medNorm.includes(nombreItem) || nombreItem.includes(medNorm));
            });

            if (itemBIC) {
                if (typeof itemBIC === "object") {
                    const valExtraido = itemBIC.cantidad ?? itemBIC.unidades ?? itemBIC.dosis ?? itemBIC.valor ?? itemBIC.frascos ?? itemBIC.ampollas;
                    if (valExtraido !== undefined && !isNaN(parseFloat(valExtraido))) {
                        cantidadBaseBIC = parseFloat(valExtraido);
                    } else {
                        // Si el campo tiene otro nombre en Firestore, busca el primer valor numérico del objeto
                        const numEnObjeto = Object.values(itemBIC).find(v => !isNaN(parseFloat(v)) && String(v).trim() !== "" && !String(v).toLowerCase().includes("ml"));
                        if (numEnObjeto !== undefined) cantidadBaseBIC = parseFloat(numEnObjeto);
                    }
                } else if (typeof itemBIC === "string") {
                    const partes = itemBIC.split(/[:|-]/);
                    if (partes[1] && !isNaN(parseFloat(partes[1]))) cantidadBaseBIC = parseFloat(partes[1]);
                }
            }
        }

        // Respaldo directo para Propofol si por algún motivo aún no carga la lista
        if (medNorm.includes("propofol") && cantidadBaseBIC === 2) {
            cantidadBaseBIC = 1;
        }

        return Math.ceil(cantidadBaseBIC * factorDias);
    }

    const dosis = window.extraerSoloNumero(dosisTexto);
    const factor = window.obtenerFactorFrecuenciaFront(posoTexto);
    const pesoInput = document.getElementById("peso");
    const peso = pesoInput ? parseFloat(pesoInput.value) || 70 : 70;

    let resultado = 0;
    const esAplicar = dosisTexto.includes("aplicar");
    if (!medTexto || !posoTexto || (dosis === 0 && !esAplicar)) return "";

    if (posoTexto.includes("c/min") || posoTexto.includes("gamas")) {
        let concentracionAmpMcg = window.extraerSoloMasa(medTexto) * (medTexto.includes("mg") ? 1000 : 1);
        if (peso > 0 && concentracionAmpMcg > 0) {
            const mcgTotalesPeriodo = dosis * peso * 60 * 24 * factorDias;
            return Math.ceil(mcgTotalesPeriodo / concentracionAmpMcg);
        }
    }
    else if (medTexto.includes("ui") || medTexto.includes("unidades")) {
        let divisor = window.extraerSoloMasa(medTexto);
        if (divisor > 0) {
            const totalPeriodo = dosis * factor * factorDias;
            resultado = Math.ceil(totalPeriodo / divisor);
        }
    }
    else if (["fresubin", "ensure", "osmolite", "survimed", "diben", "peptamen", "glucerna"].some(n => medTexto.includes(n)) ||
        posoTexto === "c/h" || posoTexto.includes("/h") || posoTexto.includes("ml/h") || posoTexto.includes("cc/h") || posoTexto.includes("gotas/min") ||
        (posoTexto.includes("24h") && (dosisTexto.includes("cc") || dosisTexto.includes("ml")))) {

        const esNutricion = ["fresubin", "ensure", "osmolite", "survimed", "diben", "peptamen", "glucerna"].some(n => medTexto.includes(n));
        if ((dosisTexto.includes("mg") || dosisTexto.includes("mcg") || dosisTexto.includes("g") || dosisTexto.includes("ui")) && !esNutricion) {
            let concentracionMasa = window.extraerSoloMasa(medTexto);
            if (concentracionMasa > 0) {
                // Normalizar si el medicamento está en mg y la dosis se indicó en mcg (o viceversa)
                if (medTexto.includes("mg") && !medTexto.includes("mcg") && dosisTexto.includes("mcg")) {
                    concentracionMasa = concentracionMasa * 1000;
                } else if (medTexto.includes("mcg") && dosisTexto.includes("mg") && !dosisTexto.includes("mcg")) {
                    concentracionMasa = concentracionMasa / 1000;
                }

                // Detectar si la infusión c/h es ponderada por peso (mcg/kg/h):
                // - Dexmedetomidina (estándar UCI en mcg/kg/h)
                // - O si escribieron "kg" en Dosis/Posología
                const esInfusionPorKiloHora =
                    medTexto.includes("dexmedetomidina") ||
                    dosisTexto.includes("kg") ||
                    posoTexto.includes("kg");

                const factorPeso = esInfusionPorKiloHora ? peso : 1;
                resultado = Math.ceil((dosis * factorPeso * 24 * factorDias) / concentracionMasa);
            }
        } else {
            const concentracionVol = window.extraerConcentracionPro(medTexto);
            let volumenDiarioML = (factor === 24 || posoTexto.includes("h")) ? (dosis * 24) : (dosis * factor);
            if (concentracionVol > 0) {
                if (esNutricion) {
                    let frascosPorDia = Math.ceil(volumenDiarioML / concentracionVol) || 1;
                    resultado = frascosPorDia * factorDias;
                } else {
                    resultado = Math.ceil((volumenDiarioML * factorDias) / concentracionVol);
                }
            }
        }
    }
    else if (dosisTexto.includes("sobre") || /\bcomp(rimidos?)?\.?\b/i.test(dosisTexto)) {
        let factorCalculo = factor < 1 ? 1 : factor;
        let tomasEnPeriodo = Math.ceil(factorCalculo * factorDias);
        resultado = Math.ceil((dosis * tomasEnPeriodo) - 1e-9);
    }
    else if (medTexto.includes("fleet") || medTexto.includes("enema")) {
        let factorCalculo = factor < 1 ? 1 : factor;
        resultado = Math.ceil(factorCalculo * factorDias);
    }
    else if (dosisTexto.includes("aplicar") || dosisTexto.includes("puff") || dosisTexto.includes("gota") || viaTexto.includes("oft") || ["crema", "pomada", "nistatina 10", "mometasona", "clotrimazol", "mupirocina", "hidrocortisona 1%"].some(t => medTexto.includes(t))) {
        resultado = 1;
    }
    else {
        let concentracionMasa = window.extraerSoloMasa(medTexto);
        const esLiquido = ["jarabe", "suspension", "gotas"].some(l => medTexto.includes(l));
        const esInyectable = viaTexto.includes("ev") || viaTexto.includes("im") || viaTexto.includes("sc") || viaTexto.includes("iv");

        // Listado completo de Frascos Ampolla / Liofilizados EV que SÍ se guardan reconstituidos durante el día
        const esFrasco = [
            "ceftriaxona", "cloxacilina", "vancomicina", "piperacilina", "meropenem", "ertapenem", "imipenem",
            "ampicilina", "penicilina", "cefazolina", "cefotaxima", "ceftazidima", "cefepime", "tigeciclina",
            "colistin", "amikacina", "voriconazol", "anidulafungina", "amfotericina", "caspofungina", "aciclovir 250",
            "ganciclovir", "hidrocortisona 100", "hidrocortisona 500", "metilprednisolona", "omeprazol 40",
            "pantoprazol 40", "esomeprazol 40", "remifentanilo", "albumina", "albúmina", "protrombina",
            "vial", "frasco", "fa", "heparina"
        ].some(f => medTexto.includes(f));

        const esCapsula = medTexto.includes("capsula") || medTexto.includes("cápsula") || medTexto.includes("cap") || [
            "omeprazol 20 mg", "celecoxib", "gabapentina", "tacrolimus", "ciclosporina", "ácido ursodesoxicólico", "acido ursodesoxicolico"
        ].some(f => medTexto.includes(f));

        const esAmpolla = !esFrasco && (medTexto.includes("ampolla") || medTexto.includes("furosemida 20 mg/2 ml") || medTexto.includes("amp") || esInyectable);
        const dosisEsML = dosisTexto.includes("ml") || dosisTexto.includes("cc");

        // Normalizar unidades evaluando la unidad principal fuera de paréntesis (evita el bug de "Paracetamol 1 g (10 mg/100 mL)")
        let dosisNormalizada = dosis;
        if (!dosisEsML && concentracionMasa > 0) {
            const medPrincipal = medTexto.replace(/\([^)]*\)/g, "").trim();
            const matchUnidadMed = medPrincipal.match(/\d+(?:[.,]\d+)?\s*(mcg|mg|g)\b/i);
            const unidadMed = matchUnidadMed ? matchUnidadMed[1].toLowerCase() : "";

            const matchUnidadDosis = dosisTexto.match(/\d+(?:[.,]\d+)?\s*(mcg|mg|g)\b/i);
            const unidadDosis = matchUnidadDosis ? matchUnidadDosis[1].toLowerCase() : "";

            if (unidadMed === "g" && unidadDosis === "mg") {
                dosisNormalizada = dosis / 1000; // Ej: Dosis 500 mg en Paracetamol 1 g o Ceftriaxona 1 g -> 0.5 g
            } else if (unidadMed === "mg" && unidadDosis === "g") {
                dosisNormalizada = dosis * 1000; // Ej: Dosis 0.5 g en Imipenem 500 mg -> 500 mg
            }
        }

        let factorCalculo = factor < 1 ? 1 : factor;
        let tomasEnPeriodo = Math.ceil(factorCalculo * factorDias);

        if (esLiquido && !esAmpolla) {
            let volumenDosisML = dosisNormalizada;
            if (!dosisEsML && concentracionMasa > 0) volumenDosisML = (dosisNormalizada * 1) / concentracionMasa;
            let capacidadFrasco = medTexto.includes("valproico") ? 120 : 100;
            resultado = Math.ceil((volumenDosisML * tomasEnPeriodo) / capacidadFrasco) || 1;
        }
        else if (esFrasco) {
            // FRASCOS / VIALES LIOFILIZADOS EV: Se guarda la fracción sobrante para las siguientes tomas del período
            if (concentracionMasa > 0) {
                let volumenVial = window.extraerConcentracionPro(medTexto) || 1;
                let fraccionFrascoPorToma = dosisEsML ? (dosisNormalizada / volumenVial) : (dosisNormalizada / concentracionMasa);
                resultado = Math.ceil((fraccionFrascoPorToma * tomasEnPeriodo) - 1e-9);
            }
        }
        else if (esAmpolla || esCapsula) {
            // AMPOLLAS Y CÁPSULAS: No se guardan abiertas entre tomas; cada administración exige unidades enteras
            if (concentracionMasa > 0) {
                let volumenAmpolla = window.extraerConcentracionPro(medTexto) || 1;
                let unidadesPorDosis = dosisEsML ? (dosisNormalizada / volumenAmpolla) : (dosisNormalizada / concentracionMasa);
                resultado = Math.ceil(unidadesPorDosis - 1e-9) * tomasEnPeriodo;
            }
        }
        else {
            // COMPRIMIDOS ORALES (se pueden fraccionar)
            if (concentracionMasa > 0) {
                const medSinTilde = window.quitarTildes(medTexto);
                if (medSinTilde.includes("hidralazina") || medSinTilde.includes("bupropion")) {
                    if (factor > 0) {
                        const compNecesarios = (dosisNormalizada / concentracionMasa) * factor * factorDias;
                        resultado = Math.max(1, Math.ceil((compNecesarios - 1e-9) / 30)) * 30;
                    }
                } else {
                    resultado = Math.ceil(((dosisNormalizada / concentracionMasa) * tomasEnPeriodo) - 1e-9);
                }
            }
        }
    }
    return resultado || "";
};

// Función maestra que devuelve el factor de despacho (Días o Fracción de Horas para Turno 24h)
window.obtenerFactorDespachoActivo = function () {
    const selectHoras = document.getElementById("selectHorasDespacho");
    const horas = selectHoras ? parseFloat(selectHoras.value) || 24 : 24;
    if (horas < 24) {
        return horas / 24; // 12h = 0.5 | 8h = 0.3333 | 6h = 0.25
    }
    return parseInt(document.getElementById("inputDias")?.value) || 1;
};

window.actualizarSaldosYSidebar = function () {
    const filas = document.querySelectorAll("#grillaFila tr");
    const diasADespachar = window.obtenerFactorDespachoActivo();
    const contenedorSaldos = document.getElementById("sidebar-saldos-content");
    if (!contenedorSaldos) return;

    let colActiva = 0;
    const headersF = document.querySelectorAll(".header-fecha");
    const totalCols = headersF.length;
    for (let i = 0; i < totalCols; i++) {
        if (headersF[i].value.trim() !== "") colActiva = i;
    }
    let limiteColumnas = colActiva + 1;

    let rut = document.getElementById("rut").value.trim();
    if (!rut) {
        const serv = document.getElementById("servicio").value || "sin_servicio";
        const cam = document.getElementById("cama").value || "sin_cama";
        rut = serv + "_" + cam;
    }

    let saldosGuardados = JSON.parse(localStorage.getItem("saldos_" + rut)) || {};
    window.nuevosSaldosParaManana = {};

    let htmlSaldos = ""; let haySaldos = false;
    window._metaMultidosisActivos = {};

    const diccMultidosis = [
        { clave: "hidralazina", capacidad: 30, unidad: "comp.", esCajaComprimidos: true, mgPorUnidad: 50 },
        { clave: "bupropion", capacidad: 30, unidad: "comp.", esCajaComprimidos: true, mgPorUnidad: 150 },
        { clave: "heparina", capacidad: 25000, unidad: "UI" },
        { clave: "salbutamol", capacidad: 200, unidad: "puffs" },
        { clave: "ipratropio", capacidad: 200, unidad: "puffs" },
        { clave: "brexotide", capacidad: 120, unidad: "puffs" },
        { clave: "budesonida", capacidad: 200, unidad: "puffs" },
        { clave: "fluticasona", capacidad: 120, unidad: "puffs" },
        { clave: "formoterol", capacidad: 120, unidad: "puffs" },
        { clave: "tiotropio", capacidad: 60, unidad: "puffs" },
        { clave: "olodaterol", capacidad: 60, unidad: "puffs" },
        { clave: "nph", capacidad: 1000, unidad: "UI" },
        { clave: "glargina", capacidad: 300, unidad: "UI" },
        { clave: "cristalina", capacidad: 1000, unidad: "UI" },
        { clave: "cloramfenicol", capacidad: 200, unidad: "gotas" },
        { clave: "lagrima", capacidad: 300, unidad: "gotas" },
        { clave: "lágrima", capacidad: 300, unidad: "gotas" },
        { clave: "pilocarpina", capacidad: 100, unidad: "gotas" },
        { clave: "proparacaina", capacidad: 300, unidad: "gotas" },
        { clave: "proparacaína", capacidad: 300, unidad: "gotas" },
        { clave: "dorzolamida", capacidad: 100, unidad: "gotas" },
        { clave: "latanoprost", capacidad: 50, unidad: "gotas" },
        { clave: "tobramicina", capacidad: 100, unidad: "gotas" }
    ];

    const diccNutriciones = ["diben", "fresubin", "survimed", "jevity", "osmolite", "smofkabiven", "smoflipid", "glucerna"];
    const diccSueros = ["sodio cloruro", "nacl", "glucosa", "glucosalino", "ringer", "sodio bicarbonato 2/3 molar 250 ml"];

    filas.forEach(fila => {
        const inputs = fila.querySelectorAll("input");
        const medNombre = inputs[0].value.trim().toLowerCase();
        const dosisTexto = inputs[2].value.trim().toLowerCase();
        const posoTexto = inputs[3].value.trim().toLowerCase();
        if (!medNombre || !dosisTexto || !posoTexto) return;

        let medLimpio = window.quitarTildes(medNombre);
        const multiData = diccMultidosis.find(m => medLimpio.includes(window.quitarTildes(m.clave)));
        const esNutricion = diccNutriciones.some(n => medNombre.includes(n));
        const esSuero = diccSueros.some(s => medNombre.includes(s));

        let liqData = null; let liqName = "";
        for (let key in DB_LIQUIDOS) {
            if (medLimpio.includes(window.quitarTildes(key.toLowerCase()))) {
                liqData = DB_LIQUIDOS[key]; liqName = key; break;
            }
        }

        if (multiData) {
            // Si pertenece a PROTOCOLOS_RESTRINGIDOS (ej. Dr. Stock o Psiquiatría) y aún no está ACEPTADO, no estampar unidades
            const rowIdFila = fila.dataset.row;
            const keyRestr = Object.keys(PROTOCOLOS_RESTRINGIDOS).find(k => medLimpio.includes(window.quitarTildes(k)));
            if (keyRestr) {
                const protRestr = PROTOCOLOS_RESTRINGIDOS[keyRestr];
                const srvActual = (document.getElementById("servicio")?.value || "").toLowerCase();
                const liberadoEnUCE = protRestr.especialidad.includes("Psiquiatría") && srvActual === "uce";
                if (!liberadoEnUCE) {
                    const estadoRestr = window.medicamentosPendientes[`${rowIdFila}|${medNombre}`]?.estado;
                    if (estadoRestr !== "ACEPTADO") {
                        for (let d = colActiva; d < limiteColumnas; d++) {
                            if (inputs[5 + d] && inputs[5 + d].dataset.manual !== "true") {
                                inputs[5 + d].value = "";
                                window.syncCheckUI(inputs[5 + d]);
                            }
                        }
                        return;
                    }
                }
            }

            let dosisNum = window.extraerSoloNumero(dosisTexto);
            let esOftalmico = ["cloramfenicol", "lagrima", "lágrima", "pilocarpina", "proparacaina", "proparacaína", "dorzolamida", "latanoprost", "tobramicina"].some(o => medNombre.includes(o));
            if (multiData.esCajaComprimidos) {
                const mgPorComp = window.extraerSoloMasa(medNombre) || multiData.mgPorUnidad || 50;
                let dosisEnMg = dosisNum;
                if (/\b\d+(?:[.,]\d+)?\s*g\b/i.test(dosisTexto) && !dosisTexto.includes("mg")) {
                    dosisEnMg = dosisNum * 1000;
                }
                dosisNum = mgPorComp > 0 ? (dosisEnMg / mgPorComp) : dosisNum;
            } else if (esOftalmico) {
                dosisNum = dosisNum * 2;
            } else if (dosisTexto.includes("gota")) {
                dosisNum = dosisNum / 20;
            }

            const factor = window.obtenerFactorFrecuenciaFront(posoTexto);
            const dosisDiaria = dosisNum * factor;
            const consumoTotal = dosisDiaria * diasADespachar;

            if (consumoTotal > 0) {
                haySaldos = true;
                let saldoPrevio = saldosGuardados[multiData.clave] !== undefined ? saldosGuardados[multiData.clave] : 0;
                let balanceActual = saldoPrevio;
                let diasDuracionUnFrasco = Math.floor(multiData.capacidad / dosisDiaria);

                for (let d = colActiva; d < limiteColumnas; d++) {
                    if (d >= totalCols) break;
                    let celdaDia = inputs[5 + d];
                    if (!celdaDia) break;
                    if (celdaDia.dataset.manual === "true") {
                        const valMan = celdaDia.value.replace("✓", "").trim().toUpperCase();
                        if (valMan !== "" && valMan !== "S/I" && valMan !== "-") {
                            const numMan = parseFloat(valMan.replace(",", "."));
                            const perdidasHoy = parseFloat(celdaDia.dataset.unidadesPerdidas || "0") || 0;
                            if (!isNaN(numMan) && numMan > 0) {
                                const efectivas = Math.max(0, numMan - perdidasHoy);
                                balanceActual += multiData.esCajaComprimidos ? efectivas : (efectivas * multiData.capacidad);
                            }
                            balanceActual -= consumoTotal;
                        }
                        continue;
                    }

                    if (balanceActual < consumoTotal) {
                        let faltante = consumoTotal - balanceActual;
                        let frascos = Math.ceil(faltante / multiData.capacidad);
                        celdaDia.value = multiData.esCajaComprimidos ? (frascos * multiData.capacidad) : frascos;
                        celdaDia.style.color = "var(--text-main)";
                        balanceActual += (frascos * multiData.capacidad);
                    } else {
                        celdaDia.value = "T";
                        celdaDia.style.color = "var(--accent-green)";
                    }
                    celdaDia.style.fontWeight = "900";
                    balanceActual -= consumoTotal;
                    window.syncCheckUI(celdaDia);
                }
                for (let d = limiteColumnas; d < totalCols; d++) { if (inputs[5 + d] && inputs[5 + d].dataset.manual !== "true") { inputs[5 + d].value = ""; window.syncCheckUI(inputs[5 + d]); } }

                balanceActual = Math.round(balanceActual * 100) / 100;
                window.nuevosSaldosParaManana[multiData.clave] = balanceActual;

                const saldoPrevioFmt = Math.round(saldoPrevio * 100) / 100;
                const gastoDiarioFmt = Math.round(dosisDiaria * 100) / 100;
                const balanceFmt = Math.round(balanceActual * 100) / 100;
                const etiquetaEnvase = multiData.esCajaComprimidos ? `1 caja (${multiData.capacidad} comp.) dura` : "1 envase dura";

                window._metaMultidosisActivos[multiData.clave] = {
                    rowId: rowIdFila,
                    clave: multiData.clave,
                    medicamento: inputs[0].value.trim(),
                    capacidad: multiData.capacidad,
                    unidad: multiData.unidad,
                    esCajaComprimidos: !!multiData.esCajaComprimidos,
                    saldoPrevio: saldoPrevioFmt,
                    balanceActual: balanceFmt,
                    dosisDiaria: gastoDiarioFmt,
                    colActiva
                };

                htmlSaldos += `
                  <div class="nutricion-item" style="border-left: 4px solid var(--accent-green); display:block;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="nutricion-info" style="text-transform:uppercase;">${medNombre}</span>
                        <div style="font-size:11px; color:var(--text-muted); display:flex; align-items:center; gap:5px;">
                            Saldo Previo: 
                            <input type="number" step="any" class="input-saldo-manual" data-clave="${multiData.clave}" value="${saldoPrevioFmt}" style="width:60px; font-size:12px; padding:3px; border-radius:4px; border:1px solid var(--glass-border); background:rgba(0,0,0,0.2); color:var(--text-main); text-align:center;">
                        </div>
                    </div>
                    <div style="margin-top: 10px; display:flex; justify-content:space-between; align-items:flex-end;">
                        <div>
                            <span class="nutricion-vol" style="color:var(--text-muted);">Gasto Diario: ${gastoDiarioFmt} ${multiData.unidad}</span>
                            <span class="nutricion-vol" style="color:var(--accent-green); font-weight:bold; margin-top:3px; font-size: 13px;">Queda para mañana: ${balanceFmt} ${multiData.unidad}</span>
                        </div>
                        <span style="font-size:10px; font-weight:bold; color:var(--accent-blue); text-align:right;">${etiquetaEnvase}<br><b style="font-size:16px;">${diasDuracionUnFrasco}</b> días</span>
                    </div>
                    <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--glass-border); display: flex; justify-content: flex-end;">
                        <button type="button" class="btn-incidencia-multi" onclick="window.abrirModalIncidenciaMultidosis('${encodeURIComponent(multiData.clave)}')">
                            <span class="material-icons-round" style="font-size: 14px;">report_problem</span>
                            REPONER / INCIDENCIA
                        </button>
                    </div>
                  </div>`;
            }
        }
        else if (liqData && !liqData.biogaia) {
            let dosisML = parseFloat(dosisTexto.match(/(\d+(\.\d+)?)/)?.[1]) || 0;
            if (dosisTexto.includes("mg") || dosisTexto.includes("ui")) dosisML = (dosisML * liqData.ml) / liqData.mg;
            else if (dosisTexto.includes("gota")) dosisML = dosisML / 20;

            const factor = window.obtenerFactorFrecuenciaFront(posoTexto);
            const consumoDiario = dosisML * factor;
            const consumoTotal = consumoDiario * diasADespachar;

            if (consumoTotal > 0) {
                haySaldos = true;
                let saldoPrevio = saldosGuardados[liqName] !== undefined ? saldosGuardados[liqName] : 0;
                let balanceActual = saldoPrevio;
                let diasDuracionUnFrasco = Math.floor(liqData.total / consumoDiario);

                for (let d = colActiva; d < limiteColumnas; d++) {
                    if (d >= totalCols) break;
                    let celdaDia = inputs[5 + d];
                    if (!celdaDia) break;
                    if (celdaDia.dataset.manual === "true") {
                        const valMan = celdaDia.value.replace("✓", "").trim().toUpperCase();
                        if (valMan !== "" && valMan !== "S/I" && valMan !== "-") {
                            const numMan = parseFloat(valMan.replace(",", "."));
                            const perdidasHoy = parseFloat(celdaDia.dataset.unidadesPerdidas || "0") || 0;
                            if (!isNaN(numMan) && numMan > 0) {
                                const efectivas = Math.max(0, numMan - perdidasHoy);
                                balanceActual += (efectivas * liqData.total);
                            }
                            balanceActual -= consumoTotal;
                        }
                        continue;
                    }

                    if (balanceActual < consumoTotal) {
                        let faltante = consumoTotal - balanceActual;
                        let frascos = Math.ceil(faltante / liqData.total);
                        celdaDia.value = frascos;
                        celdaDia.style.color = "var(--text-main)";
                        balanceActual += (frascos * liqData.total);
                    } else {
                        celdaDia.value = "T";
                        celdaDia.style.color = "#0277bd";
                    }
                    celdaDia.style.fontWeight = "900";
                    balanceActual -= consumoTotal;
                    window.syncCheckUI(celdaDia);
                }
                for (let d = limiteColumnas; d < totalCols; d++) { if (inputs[5 + d] && inputs[5 + d].dataset.manual !== "true") { inputs[5 + d].value = ""; window.syncCheckUI(inputs[5 + d]); } }
                window.nuevosSaldosParaManana[liqName] = balanceActual;

                const liqSaldoPrevFmt = Math.round(saldoPrevio * 10) / 10;
                const liqBalFmt = Math.round(balanceActual * 10) / 10;
                const liqGastoFmt = Math.round(consumoDiario * 10) / 10;

                window._metaMultidosisActivos[liqName] = {
                    rowId: fila.dataset.row,
                    clave: liqName,
                    medicamento: inputs[0].value.trim(),
                    capacidad: liqData.total,
                    unidad: "mL",
                    esCajaComprimidos: false,
                    saldoPrevio: liqSaldoPrevFmt,
                    balanceActual: liqBalFmt,
                    dosisDiaria: liqGastoFmt,
                    colActiva
                };

                htmlSaldos += `
                  <div class="nutricion-item" style="border-left: 4px solid #0277bd; display:block;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="nutricion-info" style="text-transform:uppercase;"><span class="material-icons-round" style="font-size:12px; color:#0277bd; margin-right:4px;">water_drop</span>${liqName}</span>
                        <div style="font-size:11px; color:var(--text-muted); display:flex; align-items:center; gap:5px;">
                            Saldo: 
                            <input type="number" step="any" class="input-saldo-manual" data-clave="${liqName}" value="${liqSaldoPrevFmt}" style="width:60px; font-size:12px; padding:3px; border-radius:4px; border:1px solid var(--glass-border); background:rgba(0,0,0,0.2); color:var(--text-main); text-align:center;">
                        </div>
                    </div>
                    <div style="margin-top: 10px; display:flex; justify-content:space-between; align-items:flex-end;">
                        <div>
                            <span class="nutricion-vol" style="color:var(--text-muted);">Gasto: ${liqGastoFmt} mL / día</span>
                            <span class="nutricion-vol" style="color:#0277bd; font-weight:bold; margin-top:3px; font-size: 13px;">Queda para mañana: ${liqBalFmt} mL</span>
                        </div>
                        <span style="font-size:10px; font-weight:bold; color:var(--text-muted); text-align:right;">1 frasco (${liqData.total} mL) dura<br><b style="font-size:16px; color:var(--accent-blue);">${diasDuracionUnFrasco}</b> días</span>
                    </div>
                    <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--glass-border); display: flex; justify-content: flex-end;">
                        <button type="button" class="btn-incidencia-multi" onclick="window.abrirModalIncidenciaMultidosis('${encodeURIComponent(liqName)}')">
                            <span class="material-icons-round" style="font-size: 14px;">report_problem</span>
                            REPONER / INCIDENCIA
                        </button>
                    </div>
                  </div>`;
            }
        }
        else if (esNutricion || esSuero) {
            let dosisNum = parseFloat(dosisTexto.match(/(\d+(\.\d+)?)/)?.[1]) || 0;
            let factor = window.obtenerFactorFrecuenciaFront(posoTexto);
            let esGoteo = posoTexto.includes("c/h") || posoTexto.includes("ml/h") || posoTexto.includes("cc/h");
            let volumenDiarioML = (factor === 24 || esGoteo) ? dosisNum * 24 : dosisNum * factor;
            let volumenTotalML = volumenDiarioML * diasADespachar;

            let capMatraz = 1000;
            let capRegex = medNombre.match(/(1000|500|250|100|20|5)\s*(ml|cc)/i);
            if (capRegex) capMatraz = parseInt(capRegex[1]);
            else if (medNombre.includes("2200")) capMatraz = 2053;
            else if (medNombre.includes("1800")) capMatraz = 1500;
            else if (medNombre.includes("1300")) capMatraz = 1904;

            if (volumenTotalML > 0) {
                haySaldos = true;
                let frascosPorDia = Math.ceil(volumenTotalML / capMatraz) || 1;
                let sobranteDiario = (frascosPorDia * capMatraz) - volumenTotalML;
                let tituloBadge = esNutricion ? "24 HRS HANG TIME" : "INFUSIÓN CONTINUA";
                let colorBadge = esNutricion ? "#ff9800" : "#40c4ff";

                for (let d = colActiva; d < limiteColumnas; d++) {
                    if (d >= totalCols) break;
                    let celdaDia = inputs[5 + d];
                    if (celdaDia && celdaDia.dataset.manual !== "true") {
                        celdaDia.value = frascosPorDia;
                        celdaDia.style.color = "var(--text-main)";
                        celdaDia.style.fontWeight = "900";
                        window.syncCheckUI(celdaDia);
                    }
                }
                for (let d = limiteColumnas; d < totalCols; d++) { if (inputs[5 + d] && inputs[5 + d].dataset.manual !== "true") { inputs[5 + d].value = ""; window.syncCheckUI(inputs[5 + d]); } }

                htmlSaldos += `
                  <div class="nutricion-item" style="border-left: 4px solid ${colorBadge}; display:block;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="nutricion-info" style="text-transform:uppercase;">${medNombre}</span>
                        <span class="badge" style="background:${colorBadge}; color:white; font-size:9px; padding:3px 6px; border-radius:4px;">${tituloBadge}</span>
                    </div>
                    <div style="margin-top: 10px; display:flex; justify-content:space-between; align-items:flex-end;">
                        <div>
                            <span class="nutricion-vol" style="color:var(--text-muted);">Gasto Diario: ${Math.round(volumenDiarioML)} mL</span>
                            <span class="nutricion-vol" style="color:var(--accent-red); font-weight:bold; margin-top:3px; font-size: 13px;">Desechar: ${Math.round(sobranteDiario)} mL / día</span>
                        </div>
                        <span style="font-size:10px; font-weight:bold; color:var(--accent-blue); text-align:right;">Matraces / Día<br><b style="font-size:16px;">${frascosPorDia}</b></span>
                    </div>
                  </div>`;
            }
        }
    });

    if (haySaldos) {
        contenedorSaldos.innerHTML = htmlSaldos;
        document.querySelectorAll(".input-saldo-manual").forEach(input => {
            input.addEventListener("change", function () {
                const clave = this.getAttribute("data-clave");
                const val = parseFloat(this.value) || 0;
                let rutActual = document.getElementById("rut").value.trim() || ((document.getElementById("servicio").value || "sin") + "_" + (document.getElementById("cama").value || "sincama"));
                let saldos = JSON.parse(localStorage.getItem("saldos_" + rutActual)) || {};
                saldos[clave] = val;
                localStorage.setItem("saldos_" + rutActual, JSON.stringify(saldos));
                window.actualizarSaldosYSidebar();
                window.programarAutoguardado();
            });
        });
    } else {
        contenedorSaldos.innerHTML = `
          <div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 13px; line-height: 1.5;">
            <span class="material-icons-round" style="font-size: 32px; color: var(--glass-border); margin-bottom: 10px;">science</span><br>
            Escriba un fármaco multidosis o líquido oral para monitorear sus saldos en tiempo real.
          </div>`;
    }

    window.actualizarSidebarPendientes();
};

window.guardarSaldosParaManana = function () {
    let rut = document.getElementById("rut").value.trim() || ((document.getElementById("servicio").value || "sin") + "_" + (document.getElementById("cama").value || "sincama"));
    let saldos = JSON.parse(localStorage.getItem("saldos_" + rut)) || {};
    if (window.nuevosSaldosParaManana) {
        for (let clave in window.nuevosSaldosParaManana) saldos[clave] = window.nuevosSaldosParaManana[clave];
    }
    localStorage.setItem("saldos_" + rut, JSON.stringify(saldos));
};

// ============================================================================
// 7. AUTOMATIZACIÓN DE NUEVO DÍA + MODAL DE CONCILIACIÓN ACTIVA (BOTÓN ▶)
// ============================================================================
window.columnaConciliacionDestino = null;

window.iniciarNuevoDiaWeb = function (colIndex) {
    if (window.isModoHistorico) return;

    const headersFecha = document.querySelectorAll(".header-fecha");
    const inputHeader = headersFecha[colIndex];
    if (!inputHeader) return;

    const hoy = new Date();
    const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const fechaFormateada = `${hoy.getDate()}-${meses[hoy.getMonth()]}`;

    // ========================================================================
    // CASO A: PRIMERA COLUMNA (ÍNDICE 0) -> LÍNEA BASE DIRECTA SIN MODAL
    // ========================================================================
    if (colIndex === 0) {
        inputHeader.value = fechaFormateada;
        window.actualizarSaldosYSidebar();
        window.escanearRestringidos();
        window.programarAutoguardado();

        inputHeader.style.background = "var(--accent-green)";
        inputHeader.style.color = "#000";
        setTimeout(() => {
            inputHeader.style.background = "transparent";
            inputHeader.style.color = "var(--accent-blue)";
        }, 800);
        return;
    }

    // ========================================================================
    // CASO B: COLUMNAS 1 A 9 (DÍA 2 EN ADELANTE) -> ABRIR CONCILIACIÓN ACTIVA
    // ========================================================================
    window.columnaConciliacionDestino = colIndex;
    window.abrirModalConciliacionDia(colIndex, fechaFormateada);
};

window.abrirModalConciliacionDia = function (colIndex, fechaFormateada) {
    const modal = document.getElementById("modal-conciliacion");
    const contenedorLista = document.getElementById("lista-farmacos-conciliacion");
    const subtitulo = document.getElementById("subtitulo-conciliacion");
    if (!modal || !contenedorLista) return;

    contenedorLista.innerHTML = "";
    if (subtitulo) {
        subtitulo.innerHTML = `
            Validando paso a <b>Día ${colIndex + 1} (${fechaFormateada})</b> · Revise dosis, modifique o marque sin indicación.
            <div style="margin-top: 8px;">
                <button type="button" onclick="window.toggleTodosConciliacion()" style="background: rgba(64,196,255,0.12); border: 1px solid var(--accent-blue); color: var(--accent-blue); padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 800; cursor: pointer;">
                    ALTERNAR TODOS (SIN INDICACIÓN / REACTIVAR)
                </button>
            </div>
        `;
    }

    const filas = document.querySelectorAll("#grillaFila tr");
    const diasADespachar = window.obtenerFactorDespachoActivo();
    const servicioActual = (document.getElementById("servicio")?.value || "").toLowerCase();
    const esUciUti = servicioActual === "uci" || servicioActual === "uti";

    const diccEspeciales = [
        "hidralazina", "bupropion", "heparina", "salbutamol", "ipratropio", "brexotide", "budesonida", "fluticasona",
        "formoterol", "tiotropio", "olodaterol", "nph", "glargina", "cristalina",
        "diben", "fresubin", "survimed", "jevity", "osmolite", "smofkabiven", "smoflipid",
        "glucerna", "sodio cloruro", "nacl", "glucosa", "glucosalino", "ringer",
        "sodio bicarbonato 2/3 molar 250 ml", "cloramfenicol", "lagrima", "lágrima",
        "pilocarpina", "proparacaina", "proparacaína", "dorzolamida", "latanoprost", "tobramicina"
    ];

    let totalFarmacosEnGrilla = 0;

    filas.forEach(fila => {
        const inputs = fila.querySelectorAll("input");
        const medRaw = inputs[0].value.trim();
        if (!medRaw) return;

        totalFarmacosEnGrilla++;
        const rowId = fila.dataset.row;
        const nombreMed = medRaw.toLowerCase();
        const viaTexto = inputs[1].value.trim();
        const dosisTexto = inputs[2].value.trim();
        const posoTexto = inputs[3].value.trim();
        const posoLower = posoTexto.toLowerCase();

        const inputAyer = inputs[5 + colIndex - 1];
        const valorAyer = inputAyer ? inputAyer.value.replace("✓", "").trim() : "";

        let sugerenciaHoy = "";
        let notaClinica = "";
        let iniciarOmitido = false;

        const es48h = posoLower.includes("48h");
        const es72h = posoLower.includes("72h");
        const esCarga = posoLower === "carga";
        const medLimpio = window.quitarTildes(nombreMed);
        const esPomada = dosisTexto.toLowerCase().includes("aplicar") ||
            ["nistatina 10", "mometasona", "clotrimazol", "mupirocina", "hidrocortisona 1%", "crema", "pomada", "unguento"].some(s => medLimpio.includes(window.quitarTildes(s))) ||
            viaTexto.toLowerCase() === "top";

        const isJarabe = Object.keys(DB_LIQUIDOS).some(k => medLimpio.includes(window.quitarTildes(k.toLowerCase())));
        const esEspecial = diccEspeciales.some(m => medLimpio.includes(window.quitarTildes(m))) || isJarabe;

        // 1. Verificar Albúmina según nuevo protocolo transversal (Dosis Máxima vs Días, lo que se cumpla primero)
        const esAlbumina = nombreMed.includes("albumina") || nombreMed.includes("albúmina");
        if (esAlbumina && typeof window.evaluarEstadoProtocoloAlbumina === "function") {
            const evalAlb = window.evaluarEstadoProtocoloAlbumina(fila);
            if (!evalAlb.cumple) {
                sugerenciaHoy = "";
                iniciarOmitido = true;
                notaClinica = `⚠️ ${evalAlb.etiquetaBoton} (Revisar protocolo)`;
            }
        }

        // 2. Reglas según tipo de medicamento
        const ayerFueSI = valorAyer.toUpperCase() === "S/I" || valorAyer === "-";
        const calculoBase = window.calcularDosisFila(medRaw, viaTexto, dosisTexto, posoTexto, diasADespachar, rowId);

        if (!notaClinica) {
            if (esCarga) {
                sugerenciaHoy = calculoBase || "1";
                iniciarOmitido = true;
                notaClinica = "Dosis única de carga";
            } else if (esPomada) {
                const esEnemaFila = medLimpio.includes("fleet") || medLimpio.includes("enema");
                sugerenciaHoy = "1";
                iniciarOmitido = true;
                notaClinica = esEnemaFila ? "Enema (según requerimiento)" : "Tópico / Pomada (según requerimiento)";
            } else if (es48h || es72h) {
                let diasDesdeUltimaDosis = 0;
                let ultimaDosisValor = "";
                for (let i = colIndex - 1; i >= 0; i--) {
                    let val = inputs[5 + i].value.replace("✓", "").trim();
                    diasDesdeUltimaDosis++;
                    let num = parseFloat(val);
                    if (val !== "" && val.toUpperCase() !== "S/I" && !isNaN(num) && num > 0) {
                        ultimaDosisValor = val;
                        break;
                    }
                }
                if (es48h && diasDesdeUltimaDosis === 2 && ultimaDosisValor !== "") {
                    sugerenciaHoy = ultimaDosisValor;
                    notaClinica = "Corresponde hoy (c/48h)";
                } else if (es72h && diasDesdeUltimaDosis === 3 && ultimaDosisValor !== "") {
                    sugerenciaHoy = ultimaDosisValor;
                    notaClinica = "Corresponde hoy (c/72h)";
                } else {
                    sugerenciaHoy = ultimaDosisValor || calculoBase || "1";
                    iniciarOmitido = true;
                    notaClinica = `No corresponde hoy (${posoTexto})`;
                }
            } else if (esEspecial) {
                if (ayerFueSI) {
                    sugerenciaHoy = calculoBase || "T";
                    iniciarOmitido = true;
                    notaClinica = "Sin indicación ayer (S/I)";
                } else if (medLimpio.includes("hidralazina") || medLimpio.includes("bupropion")) {
                    const claveCaja30 = medLimpio.includes("bupropion") ? "bupropion" : "hidralazina";
                    const mgDefault = claveCaja30 === "bupropion" ? 150 : 50;
                    const saldoCaja = window.nuevosSaldosParaManana?.[claveCaja30] ?? 0;
                    const mgComp = window.extraerSoloMasa(nombreMed) || mgDefault;
                    const dNum = window.extraerSoloNumero(dosisTexto);
                    const fNum = window.obtenerFactorFrecuenciaFront(posoTexto);
                    const consumoCaja = (mgComp > 0 ? (dNum / mgComp) : dNum) * fNum * diasADespachar;
                    sugerenciaHoy = (saldoCaja >= consumoCaja && consumoCaja > 0) ? "T" : (calculoBase || "30");
                    notaClinica = `Caja 30 comp. (Saldo: ${Math.round(saldoCaja * 100) / 100} comp.)`;
                } else {
                    sugerenciaHoy = valorAyer !== "" ? valorAyer : (calculoBase || "T");
                    notaClinica = "Multidosis / Control de saldo";
                }
            } else {
                if (valorAyer !== "" && !ayerFueSI) {
                    sugerenciaHoy = valorAyer;
                } else {
                    sugerenciaHoy = calculoBase || "1";
                    iniciarOmitido = true;
                    notaClinica = ayerFueSI ? "Sin indicación ayer (S/I)" : "Sin despacho ayer";
                }
            }
        }

        const item = document.createElement("div");
        item.className = "item-conciliacion" + (iniciarOmitido ? " estado-omitido" : "");
        item.dataset.rowId = rowId;
        item.dataset.esEspecial = esEspecial ? "true" : "false";
        item.dataset.sugerenciaOriginal = sugerenciaHoy;

        const esquemaStr = [viaTexto, dosisTexto, posoTexto].filter(Boolean).join(" · ");

        item.innerHTML = `
            <div>
                <div class="med-nombre-concil">${medRaw}</div>
                <div class="med-esquema-concil">${esquemaStr || "Sin posología completa"} ${notaClinica ? `<span style="color:var(--accent-blue); font-weight:700;">(${notaClinica})</span>` : ""}</div>
            </div>
            <div class="badge-ayer-concil" title="Unidades registradas en el día anterior">
                ${valorAyer !== "" ? valorAyer : "—"}
            </div>
            <div>
                <input type="text" class="input-hoy-concil" value="${iniciarOmitido ? "S/I" : sugerenciaHoy}" placeholder="S/I" ${iniciarOmitido ? "disabled" : ""} autocomplete="off">
            </div>
            <div style="text-align: center;">
                <button type="button" class="btn-toggle-estado-concil ${iniciarOmitido ? "modo-reactivar" : ""}" onclick="window.toggleEstadoFilaConciliacion(this)">
                    ${iniciarOmitido ? "REACTIVAR" : "SIN INDICACIÓN"}
                </button>
            </div>
        `;

        contenedorLista.appendChild(item);
    });

    if (totalFarmacosEnGrilla === 0) {
        contenedorLista.innerHTML = `
            <div style="text-align: center; padding: 30px 15px; color: var(--text-muted); font-size: 13px;">
                <span class="material-icons-round" style="font-size: 36px; display: block; margin-bottom: 8px; opacity: 0.5;">medication_liquid</span>
                No hay medicamentos ingresados en la grilla para arrastrar.
            </div>`;
    }

    modal.style.display = "flex";
    setTimeout(() => {
        modal.classList.add("show");
        contenedorLista.scrollTop = 0;
        const primerInputHabilitado = contenedorLista.querySelector(".input-hoy-concil:not(:disabled)");
        if (primerInputHabilitado) {
            primerInputHabilitado.focus({ preventScroll: true });
            primerInputHabilitado.select();
        }
    }, 15);
};

window.toggleTodosConciliacion = function () {
    const items = document.querySelectorAll("#lista-farmacos-conciliacion .item-conciliacion");
    const hayAlgunoActivo = Array.from(items).some(item => !item.classList.contains("estado-omitido"));
    items.forEach(item => {
        const btn = item.querySelector(".btn-toggle-estado-concil");
        const estaOmitido = item.classList.contains("estado-omitido");
        if (hayAlgunoActivo && !estaOmitido) {
            window.toggleEstadoFilaConciliacion(btn);
        } else if (!hayAlgunoActivo && estaOmitido) {
            window.toggleEstadoFilaConciliacion(btn);
        }
    });
};

window.toggleEstadoFilaConciliacion = function (btn) {
    const filaItem = btn.closest(".item-conciliacion");
    const inputHoy = filaItem.querySelector(".input-hoy-concil");
    const estaOmitido = filaItem.classList.contains("estado-omitido");

    if (estaOmitido) {
        filaItem.classList.remove("estado-omitido");
        inputHoy.disabled = false;
        const sugerencia = filaItem.dataset.sugerenciaOriginal || "1";
        inputHoy.value = sugerencia;
        btn.textContent = "SIN INDICACIÓN";
        btn.classList.remove("modo-reactivar");
    } else {
        filaItem.classList.add("estado-omitido");
        inputHoy.value = "S/I";
        inputHoy.disabled = true;
        btn.textContent = "REACTIVAR";
        btn.classList.add("modo-reactivar");
    }
};

window.cerrarModalConciliacion = function () {
    const modal = document.getElementById("modal-conciliacion");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => {
        modal.style.display = "none";
        window.columnaConciliacionDestino = null;
    }, 250);
};

window.agregarFilaNuevaConciliacion = function () {
    const contenedorLista = document.getElementById("lista-farmacos-conciliacion");
    if (!contenedorLista) return;

    if (contenedorLista.querySelector(".material-icons-round")) {
        const tieneItems = contenedorLista.querySelector(".item-conciliacion, .item-conciliacion-nuevo");
        if (!tieneItems) contenedorLista.innerHTML = "";
    }

    const divNuevo = document.createElement("div");
    divNuevo.className = "item-conciliacion-nuevo";
    divNuevo.innerHTML = `
        <div class="grid-inputs-nuevo-concil">
            <input type="text" class="input-nuevo-concil inp-nuevo-med" data-lista="nombres" placeholder="🔍 Escriba el nombre completo del nuevo medicamento..." autocomplete="off">
            <input type="text" class="input-nuevo-concil inp-nuevo-via" data-lista="vias" placeholder="Vía (Ej: EV, O)" autocomplete="off" style="text-align:center;">
            <input type="text" class="input-nuevo-concil inp-nuevo-dosis" data-lista="dosis" placeholder="Dosis (Ej: 1 g)" autocomplete="off" style="text-align:center;">
            <input type="text" class="input-nuevo-concil inp-nuevo-poso" data-lista="posologias" placeholder="Posol. (Ej: c/8h)" autocomplete="off" style="text-align:center;">
        </div>
        <div class="badge-ayer-concil" style="color: var(--accent-blue); font-size: 11px; letter-spacing: 0.5px;">
            NUEVO
        </div>
        <div>
            <input type="text" class="input-hoy-concil" value="" placeholder="Auto" autocomplete="off">
        </div>
        <div style="text-align: center;">
            <button type="button" class="btn-eliminar-nuevo-concil" onclick="this.closest('.item-conciliacion-nuevo').remove()">
                QUITAR
            </button>
        </div>
    `;

    const inpMed = divNuevo.querySelector(".inp-nuevo-med");
    const inpVia = divNuevo.querySelector(".inp-nuevo-via");
    const inpDosis = divNuevo.querySelector(".inp-nuevo-dosis");
    const inpPoso = divNuevo.querySelector(".inp-nuevo-poso");
    const inpHoy = divNuevo.querySelector(".input-hoy-concil");

    const recalcularSugerenciaNuevo = () => {
        let posoVal = inpPoso.value.trim();
        if (/^\d+$/.test(posoVal)) {
            posoVal += "h";
            inpPoso.value = posoVal;
        }
        const medVal = inpMed.value.trim();
        const viaVal = inpVia.value.trim();
        let dosisVal = inpDosis.value.trim();

        if (medVal && dosisVal) {
            const convNuevo = window.convertirUnidadDosisAlFarmaco(medVal, dosisVal, viaVal, posoVal);
            if (convNuevo.convertido) {
                dosisVal = convNuevo.valorFinal;
                inpDosis.value = convNuevo.valorFinal;
                window.resaltarConversionDosis(inpDosis, medVal, convNuevo);
            }
        }

        if (medVal && posoVal) {
            const diasADespachar = window.obtenerFactorDespachoActivo();
            const calculado = window.calcularDosisFila(medVal, viaVal, dosisVal, posoVal, diasADespachar, null);
            if (calculado !== "" && !inpHoy.dataset.editadoManual) {
                inpHoy.value = calculado;
            }
        }
    };

    [inpMed, inpVia, inpDosis, inpPoso].forEach(el => {
        el.addEventListener("change", recalcularSugerenciaNuevo);
        el.addEventListener("blur", recalcularSugerenciaNuevo);
    });

    inpHoy.addEventListener("input", () => {
        inpHoy.dataset.editadoManual = "true";
    });

    contenedorLista.appendChild(divNuevo);
    contenedorLista.scrollTop = contenedorLista.scrollHeight;
    setTimeout(() => inpMed.focus(), 30);
};

window.confirmarConciliacionDia = function () {
    const colIndex = window.columnaConciliacionDestino;
    if (colIndex === null || colIndex === undefined) return;

    const headersFecha = document.querySelectorAll(".header-fecha");
    const inputHeader = headersFecha[colIndex];
    if (!inputHeader) return;

    // 1. Consolidar los saldos del día anterior
    if (colIndex > 0) window.guardarSaldosParaManana();

    // 2. Estampar la fecha de hoy en el encabezado de la columna
    const hoy = new Date();
    const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    inputHeader.value = `${hoy.getDate()}-${meses[hoy.getMonth()]}`;

    // 3. Volcar las decisiones de los fármacos arrastrados hacia la grilla principal
    const itemsModal = document.querySelectorAll("#lista-farmacos-conciliacion .item-conciliacion");
    itemsModal.forEach(item => {
        const rowId = item.dataset.rowId;
        const esEspecial = item.dataset.esEspecial === "true";
        const sugerenciaOriginal = item.dataset.sugerenciaOriginal || "";
        const estaOmitido = item.classList.contains("estado-omitido");
        const valorElegido = item.querySelector(".input-hoy-concil").value.trim();

        const filaReal = document.querySelector(`#grillaFila tr[data-row="${rowId}"]`);
        if (!filaReal) return;

        const inputs = filaReal.querySelectorAll("input");
        const inputHoyReal = inputs[5 + colIndex];
        if (!inputHoyReal) return;

        if (estaOmitido || valorElegido === "" || valorElegido.toUpperCase() === "S/I") {
            // Estampar "S/I" claramente en la grilla y bloquear contra sobreescritura automática
            inputHoyReal.value = "S/I";
            inputHoyReal.style.color = "var(--accent-red)";
            inputHoyReal.style.fontWeight = "800";
            inputHoyReal.dataset.omitidoConciliacion = "true";
            inputHoyReal.dataset.manual = "true";
            window.syncCheckUI(inputHoyReal);
        } else {
            delete inputHoyReal.dataset.omitidoConciliacion;
            if (esEspecial && valorElegido === sugerenciaOriginal) {
                delete inputHoyReal.dataset.manual;
            } else {
                inputHoyReal.value = valorElegido;
                inputHoyReal.style.color = "var(--text-main)";
                inputHoyReal.style.fontWeight = "900";
                inputHoyReal.dataset.manual = "true";
            }
            window.syncCheckUI(inputHoyReal);
        }

        const nombreMed = inputs[0].value.trim().toLowerCase();
        if (nombreMed.includes("albumina") || nombreMed.includes("albúmina")) {
            setTimeout(() => { inputs[3].dispatchEvent(new Event("change", { bubbles: true })); }, 50);
        }
    });

    // 3B. Insertar los NUEVOS medicamentos agregados en el modal en las primeras filas vacías de la grilla
    const itemsNuevos = document.querySelectorAll("#lista-farmacos-conciliacion .item-conciliacion-nuevo");
    const filasGrilla = Array.from(document.querySelectorAll("#grillaFila tr"));

    itemsNuevos.forEach(itemNuevo => {
        const medVal = itemNuevo.querySelector(".inp-nuevo-med").value.trim();
        const viaVal = itemNuevo.querySelector(".inp-nuevo-via").value.trim();
        const dosisVal = itemNuevo.querySelector(".inp-nuevo-dosis").value.trim();
        const posoVal = itemNuevo.querySelector(".inp-nuevo-poso").value.trim();
        const cantHoyVal = itemNuevo.querySelector(".input-hoy-concil").value.trim();

        if (!medVal) return;

        const filaLibre = filasGrilla.find(f => f.querySelectorAll("input")[0].value.trim() === "");
        if (!filaLibre) return;

        const inputs = filaLibre.querySelectorAll("input");
        inputs[0].value = medVal;
        inputs[1].value = viaVal;
        inputs[2].value = dosisVal;
        inputs[3].value = posoVal;

        // Días previos al inicio de este nuevo tratamiento quedan con "-" bloqueado
        for (let d = 0; d < colIndex; d++) {
            if (inputs[5 + d]) {
                inputs[5 + d].value = "-";
                inputs[5 + d].style.color = "var(--text-muted)";
                inputs[5 + d].dataset.omitidoConciliacion = "true";
                inputs[5 + d].dataset.manual = "true";
                window.syncCheckUI(inputs[5 + d]);
            }
        }

        inputs[3].dispatchEvent(new Event("change", { bubbles: true }));

        if (cantHoyVal !== "" && inputs[5 + colIndex]) {
            inputs[5 + colIndex].value = cantHoyVal;
            inputs[5 + colIndex].style.color = "var(--text-main)";
            inputs[5 + colIndex].style.fontWeight = "900";
            inputs[5 + colIndex].dataset.manual = "true";
            window.syncCheckUI(inputs[5 + colIndex]);
        }
    });

    // 4. Actualizar motores clínicos y autoguardado en Firestore
    window.actualizarSaldosYSidebar();
    window.escanearInteraccionesGlobales();
    window.escanearAlergias();
    window.escanearRestringidos();
    window.programarAutoguardado();

    // 5. Efecto visual de confirmación en la cabecera de fecha
    inputHeader.style.background = "var(--accent-green)";
    inputHeader.style.color = "#000";
    setTimeout(() => {
        inputHeader.style.background = "transparent";
        inputHeader.style.color = "var(--accent-blue)";
    }, 800);

    document.getElementById("menu-flotante").style.display = "none";
    window.cerrarModalConciliacion();
};

// Navegación rápida con Enter y Escape dentro del Modal de Conciliación
document.addEventListener("keydown", function (e) {
    const modalConcil = document.getElementById("modal-conciliacion");
    if (!modalConcil || !modalConcil.classList.contains("show")) return;

    const menuFlotante = document.getElementById("menu-flotante");
    const menuAbierto = menuFlotante && menuFlotante.style.display === "block";

    if (e.key === "Escape" && !menuAbierto) {
        e.preventDefault();
        window.cerrarModalConciliacion();
    } else if (e.key === "Enter" && e.target.classList.contains("input-nuevo-concil")) {
        // Saltar de Medicamento -> Vía -> Dosis -> Posología -> Cantidad Hoy con Enter
        const filaNueva = e.target.closest(".item-conciliacion-nuevo");
        if (filaNueva) {
            const camposFila = Array.from(filaNueva.querySelectorAll(".input-nuevo-concil, .input-hoy-concil"));
            const idxCampo = camposFila.indexOf(e.target);
            if (idxCampo > -1 && idxCampo < camposFila.length - 1) {
                setTimeout(() => {
                    camposFila[idxCampo + 1].focus();
                    camposFila[idxCampo + 1].select();
                }, 60);
            }
        }
    } else if (e.key === "Enter" && e.target.classList.contains("input-hoy-concil") && !menuAbierto) {
        e.preventDefault();
        const inputsHabilitados = Array.from(modalConcil.querySelectorAll(".input-hoy-concil:not(:disabled)"));
        const idx = inputsHabilitados.indexOf(e.target);
        if (idx > -1 && idx < inputsHabilitados.length - 1) {
            inputsHabilitados[idx + 1].focus();
            inputsHabilitados[idx + 1].select();
        } else {
            window.confirmarConciliacionDia();
        }
    }
});

// ============================================================================
// 8. ESCÁNERES CLÍNICOS CDSS (SOBREDOSIS, ALERGIAS, INTERACCIONES, RESTRINGIDOS)
// ============================================================================
window.evaluarCDSSLocal = function (fila, medTexto, posoTexto, totalDiarioUnidades, dosisTexto, silencioso = false) {
    const celdaResultado = fila.querySelectorAll("input")[4];
    const contenedorAlerta = fila.querySelector(".mensaje-reaccion");
    const rowId = fila.dataset.row;
    const firmaSD = `${rowId}|${medTexto.toUpperCase()}`;

    const medLow = window.quitarTildes((medTexto || "").toLowerCase().trim());
    const posoLow = (posoTexto || "").toLowerCase().trim();
    const dosisLow = (dosisTexto || "").toLowerCase().trim();
    const servicioActual = window.quitarTildes((document.getElementById("servicio")?.value || "").toLowerCase().trim());

    // Detectar si el paciente está en unidad crítica: UCI, UTI, UCM / UTIM o REA Urgencia
    const esPacienteUPC = ["uci", "uti", "ucm", "utim"].includes(servicioActual) ||
        (servicioActual.includes("urgencia") && (document.getElementById("cama")?.value || "").toUpperCase().includes("REA"));

    celdaResultado.classList.remove("alerta-sobredosis");
    celdaResultado.style.color = "var(--text-main)";
    celdaResultado.style.fontWeight = "bold";
    if (contenedorAlerta) contenedorAlerta.style.display = "none";

    // 1. Excepciones directas (Infusiones continuas, cargas y gotas oftálmicas/orales)
    if (posoLow === "c/h" || posoLow.includes("min") || posoLow === "carga" || dosisLow.includes("gota") || dosisLow.includes("aplicar")) {
        celdaResultado.value = "✅ OK";
        celdaResultado.style.color = "var(--accent-green)";
        return;
    }

    // 2. MOTOR ESPECIAL DE INHALADORES (SALA BÁSICA vs. PACIENTE CRÍTICO UPC: UCI / UTI / UCM)
    const listaInhaladores = ["salbutamol", "ipratropio", "budesonida", "formoterol", "fluticasona", "brexotide", "tiotropio", "olodaterol"];
    const esInhalador = dosisLow.includes("puff") || listaInhaladores.some(inh => medLow.includes(inh));

    if (esInhalador) {
        const puffsPorVez = window.extraerSoloNumero(dosisLow);
        const factorFrec = window.obtenerFactorFrecuenciaFront(posoLow);
        const puffsDiarios = puffsPorVez * factorFrec;

        // Topes diarios de Puffs según medicamento y unidad clínica (Sala vs UPC/Ventilado)
        let maxPuffsPermitidos = esPacienteUPC ? 32 : 16; // Por defecto rescate (Salbutamol / Ipratropio)
        if (medLow.includes("tiotropio") || medLow.includes("olodaterol")) {
            maxPuffsPermitidos = esPacienteUPC ? 4 : 2;
        } else if (medLow.includes("brexotide") || medLow.includes("fluticasona") || medLow.includes("budesonida") || medLow.includes("formoterol")) {
            maxPuffsPermitidos = esPacienteUPC ? 16 : 8; // Corticoides inhalados / LABA
        } else if (medLow.includes("salbutamol") || medLow.includes("ipratropio")) {
            maxPuffsPermitidos = esPacienteUPC ? 48 : 16; // En UPC (UCI/UTI/UCM) permite hasta 8 puff c/4h (48/día) sin bloquear
        }

        if (puffsDiarios > maxPuffsPermitidos) {
            if (window.sobredosisValidadas.has(firmaSD)) {
                celdaResultado.value = "✅ VAL.";
                celdaResultado.style.color = "var(--accent-green)";
                return;
            }
            const msgInhalador = `Dosis inhalatoria elevada (${puffsDiarios} puffs/día). El límite habitual en ${esPacienteUPC ? "UPC" : "Sala Básica"} es de ${maxPuffsPermitidos} puffs/día. Riesgo de taquicardia, temblor o hipopotasemia.`;
            celdaResultado.classList.add("alerta-sobredosis");
            celdaResultado.value = "⚠️ SOBREDOSIS";
            if (contenedorAlerta) {
                contenedorAlerta.innerHTML = "⚠️ ALERTA: " + msgInhalador;
                contenedorAlerta.style.background = "#ff5252";
                contenedorAlerta.style.display = "block";
            }
            if (!silencioso && !window.alertasEmitidas.has(firmaSD)) {
                window.alertasEmitidas.add(firmaSD);
                window.tipoAlertaActual = "SOBREDOSIS";
                window.filaAlertaActiva = rowId;
                window.mostrarModalAlerta(medTexto, msgInhalador);
            }
            return;
        } else {
            window.alertasEmitidas.delete(firmaSD);
            celdaResultado.value = "✅ OK";
            celdaResultado.style.color = "var(--accent-green)";
            return;
        }
    }

    // 3. EVALUACIÓN ESTÁNDAR DEL CATÁLOGO CDSS (COMPRIMIDOS, AMPOLLAS, VIALES)
    if (window.datosGlobales && window.datosGlobales.catalogo) {
        const dataCDSS = window.datosGlobales.catalogo.find(m => {
            const catLimpio = window.quitarTildes((m.medicamento || "").toLowerCase().trim());
            return catLimpio === medLow || (catLimpio && medLow.includes(catLimpio));
        });

        if (dataCDSS) {
            const dosisNum = window.extraerSoloNumero(dosisTexto);
            const factor = window.obtenerFactorFrecuenciaFront(posoTexto);
            const mgDiarios = dosisNum * factor;
            const maxDosisNum = window.extraerSoloNumero(String(dataCDSS.dosisMaxima));

            if (!isNaN(maxDosisNum) && maxDosisNum > 0 && mgDiarios > maxDosisNum) {
                if (window.sobredosisValidadas.has(firmaSD)) {
                    celdaResultado.value = "✅ VAL.";
                    celdaResultado.style.color = "var(--accent-green)";
                    return;
                }

                const matchUnidadDosis = dosisLow.match(/(comp(?:rimidos?)?\.?|mcg|µg|ug|mg|g|ui|u|ml|cc|meq)\b/i);
                const matchUnidadMax = String(dataCDSS.dosisMaxima || "").toLowerCase().match(/(comp(?:rimidos?)?\.?|mcg|µg|ug|mg|g|ui|u|ml|cc|meq)\b/i);
                const medSinPar = medLow.replace(/\([^)]*\)/g, " ");
                const matchUnidadMed = medSinPar.match(/\d+(?:[.,]\d+)?\s*(mcg|µg|ug|mg|g|ui|u|meq)\b/i);
                let unidadMostrar = (matchUnidadDosis?.[1] || matchUnidadMax?.[1] || matchUnidadMed?.[1] || "mg").toLowerCase();
                if (unidadMostrar === "ui" || unidadMostrar === "u") unidadMostrar = "UI";
                else if (unidadMostrar.startsWith("comp")) unidadMostrar = "comp.";

                const maxDosisFmt = Math.round(maxDosisNum * 100) / 100;
                const dosisDiariaFmt = Math.round(mgDiarios * 100) / 100;
                const textoBaseAlerta = (dataCDSS.alertaSobredosis || "La dosis prescrita supera la dosis máxima diaria recomendada.").trim();
                const mensajeCompleto = `${textoBaseAlerta} (Límite máximo: ${maxDosisFmt} ${unidadMostrar}/día / Prescrita: ${dosisDiariaFmt} ${unidadMostrar}/día)`;

                celdaResultado.classList.add("alerta-sobredosis");
                celdaResultado.value = "⚠️ SOBREDOSIS";
                if (contenedorAlerta) {
                    contenedorAlerta.innerHTML = "⚠️ ALERTA: " + mensajeCompleto;
                    contenedorAlerta.style.background = "#ff5252";
                    contenedorAlerta.style.display = "block";
                }

                if (!silencioso && !window.alertasEmitidas.has(firmaSD)) {
                    window.alertasEmitidas.add(firmaSD);
                    window.tipoAlertaActual = "SOBREDOSIS";
                    window.filaAlertaActiva = rowId;
                    window.mostrarModalAlerta(medTexto, mensajeCompleto);
                }
                return;
            } else {
                window.alertasEmitidas.delete(firmaSD);
            }
        }
    }
    celdaResultado.value = "✅ OK";
    celdaResultado.style.color = "var(--accent-green)";
};

window.escanearAlergias = function () {
    const inputAlergia = document.getElementById("alergiaPaciente");
    if (!inputAlergia) return;

    const alergiaValRaw = inputAlergia.value.trim().toLowerCase();
    const listaAlergias = alergiaValRaw.split(/,|\s+y\s+|-/)
        .map(a => window.quitarTildes(a.trim()))
        .filter(a => a.length > 2 && !["ninguna", "no conoce", "negativo", "n/a", "no refiere"].includes(a));

    const familiasAlergias = {
        "penicilina": ["amoxicilina", "ampicilina", "cloxacilina", "piperacilina", "penicilina", "amoxi"],
        "aines": ["ketorolaco", "ibuprofeno", "naproxeno", "diclofenaco", "ketoprofeno", "meloxicam", "celecoxib", "aspirina", "acetilsalicilico"],
        "cefalosporinas": ["cefazolina", "ceftriaxona", "cefotaxima", "ceftazidima", "cefadroxilo", "cefepime"],
        "sulfas": ["cotrimoxazol", "sulfametoxazol", "sulfadiazina"]
    };

    const filas = document.querySelectorAll("#grillaFila tr");

    filas.forEach(fila => {
        const inputNombre = fila.querySelector('input[data-lista="nombres"]');
        const celdaResultado = fila.querySelectorAll("input")[4];
        const contenedorAlerta = fila.querySelector(".mensaje-reaccion");
        if (!inputNombre || !celdaResultado || !inputNombre.value.trim()) return;

        const nombreMed = window.quitarTildes(inputNombre.value.trim().toLowerCase());
        const firmaAlergia = `${fila.dataset.row}|ALERGIA|${nombreMed}`;
        if (celdaResultado.value.includes("✅ AUTORIZADO")) return;

        let alergiaDetectada = null;
        let esCruceFamiliar = false;

        if (listaAlergias.length > 0) {
            alergiaDetectada = listaAlergias.find(al => nombreMed.includes(al) || al.includes(nombreMed));
            if (!alergiaDetectada) {
                for (let al of listaAlergias) {
                    for (let familia in familiasAlergias) {
                        if (al.includes(familia) || familia.includes(al)) {
                            if (familiasAlergias[familia].some(f => nombreMed.includes(f))) {
                                alergiaDetectada = familia;
                                esCruceFamiliar = true;
                                break;
                            }
                        }
                    }
                    if (alergiaDetectada) break;
                }
            }
        }

        if (alergiaDetectada) {
            celdaResultado.classList.add("alerta-alergia", "alerta-sobredosis");
            celdaResultado.value = "⚠️ ALERGIA";
            celdaResultado.style.color = "#ff5252";

            let msgAlerta = esCruceFamiliar ? `<b>ALERGIA CRUZADA:</b> Familia ${alergiaDetectada.toUpperCase()}` : `<b>ALERGIA DEL PACIENTE:</b> ${alergiaDetectada.toUpperCase()}`;
            if (contenedorAlerta) {
                contenedorAlerta.innerHTML = msgAlerta;
                contenedorAlerta.style.background = "#d93025";
                contenedorAlerta.style.display = "block";
            }

            if (!window.isCargandoPerfil && !window.alertasEmitidas.has(firmaAlergia) && !document.getElementById("modal-overlay").classList.contains("show")) {
                window.alertasEmitidas.add(firmaAlergia);
                window.tipoAlertaActual = "ALERGIA";
                window.filaAlertaActiva = fila.dataset.row;
                window.datosAlergiaActiva = { medicamento: inputNombre.value, alergia: alergiaDetectada };
                window.mostrarModalAlergia(inputNombre.value, alergiaDetectada, esCruceFamiliar);
            }
        } else if (celdaResultado.value === "⚠️ ALERGIA") {
            celdaResultado.classList.remove("alerta-alergia", "alerta-sobredosis");
            celdaResultado.value = "✅ OK";
            celdaResultado.style.color = "var(--accent-green)";
            if (contenedorAlerta) contenedorAlerta.style.display = "none";
        }
    });
};

window.escanearInteraccionesGlobales = function () {
    if (!window.datosGlobales || !window.datosGlobales.matrizInteracciones) return;
    const filas = document.querySelectorAll("#grillaFila tr");
    let medsEnGrilla = [];

    filas.forEach(fila => {
        const inputNombre = fila.querySelector('input[data-lista="nombres"]');
        const nombreMed = inputNombre.value.trim().toUpperCase();
        if (nombreMed) {
            medsEnGrilla.push({ nombreCompleto: nombreMed, rowId: fila.dataset.row, celdaAlerta: fila.querySelectorAll("input")[4] });
        }
    });

    if (medsEnGrilla.length < 2) return;
    const matriz = window.datosGlobales.matrizInteracciones;
    let modalAbierto = false;

    for (let i = 0; i < medsEnGrilla.length; i++) {
        for (let j = i + 1; j < medsEnGrilla.length; j++) {
            const m1 = medsEnGrilla[i]; const m2 = medsEnGrilla[j];
            const firmaCruce = [m1.nombreCompleto, m2.nombreCompleto].sort().join("|");
            if (window.interaccionesValidadas.has(firmaCruce)) continue;

            const alerta = matriz.find(int =>
                (m1.nombreCompleto.includes((int.medA || "").toUpperCase()) && m2.nombreCompleto.includes((int.medB || "").toUpperCase())) ||
                (m1.nombreCompleto.includes((int.medB || "").toUpperCase()) && m2.nombreCompleto.includes((int.medA || "").toUpperCase()))
            );

            if (alerta) {
                m1.celdaAlerta.classList.add("alerta-interaccion");
                if (!m1.celdaAlerta.value.includes("CRUCE")) m1.celdaAlerta.value = "⚠️ CRUCE";
                m1.celdaAlerta.nextElementSibling.innerHTML = `<b>CRUCE:</b> ${alerta.medA} + ${alerta.medB}`;
                m1.celdaAlerta.nextElementSibling.style.background = "#ff9800";

                m2.celdaAlerta.classList.add("alerta-interaccion");
                if (!m2.celdaAlerta.value.includes("CRUCE")) m2.celdaAlerta.value = "⚠️ CRUCE";
                m2.celdaAlerta.nextElementSibling.innerHTML = `<b>CRUCE:</b> ${alerta.medA} + ${alerta.medB}`;
                m2.celdaAlerta.nextElementSibling.style.background = "#ff9800";

                if (!window.isCargandoPerfil && !modalAbierto && !window.alertasEmitidas.has(firmaCruce) && !document.getElementById("modal-overlay").classList.contains("show")) {
                    window.alertasEmitidas.add(firmaCruce);
                    window.tipoAlertaActual = "INTERACCION";
                    window.datosInteraccionActiva = { m1, m2, alerta };
                    window.mostrarModalInteraccion(alerta);
                    modalAbierto = true;
                }
            }
        }
    }
};

window.escanearRestringidos = function () {
    const filas = document.querySelectorAll("#grillaFila tr");
    const firmasActivas = new Set();
    const servicioActual = (document.getElementById("servicio").value || "").toLowerCase();
    const esUciUti = servicioActual === "uci" || servicioActual === "uti";

    const diagnosticoTexto = (document.getElementById("diagnostico").value || "").toLowerCase();
    const esPacienteOncologico = /\b(ca|cáncer|cancer|oncologia|oncología)\b/.test(diagnosticoTexto);
    const esFallaRenal = /\b(falla renal|insuficiencia renal|irc|ira|enfermedad renal)\b/i.test(diagnosticoTexto);

    let requiereActualizarSidebar = false;

    filas.forEach(fila => {
        const rowId = fila.dataset.row;
        const inputs = fila.querySelectorAll("input");
        const nombreMed = inputs[0].value.trim().toLowerCase();
        const posoTexto = inputs[3].value.trim();
        const celdaAlerta = inputs[4];

        if (!nombreMed || !posoTexto) return;

        let protocolo = null;
        let tipoRestriccion = "ESTANDAR";
        const firmaRestringido = `${rowId}|${nombreMed}`;

        const dosisTextoFila = inputs[2].value.trim();
        let keyEncontrada = Object.keys(PROTOCOLOS_RESTRINGIDOS).find(k => nombreMed.includes(k));

        // Regla especial Olanzapina: liberada si la dosis diaria total es <= 10 mg/día
        if (keyEncontrada === "olanzapina") {
            const dNum = window.extraerSoloNumero(dosisTextoFila);
            const fNum = window.obtenerFactorFrecuenciaFront(posoTexto);
            if ((dNum * fNum) <= 10) {
                keyEncontrada = null;
            }
        }

        if (keyEncontrada) {
            if (!(PROTOCOLOS_RESTRINGIDOS[keyEncontrada].especialidad.includes("Psiquiatría") && servicioActual === "uce")) {
                protocolo = PROTOCOLOS_RESTRINGIDOS[keyEncontrada];
            }
        }
        else if (nombreMed.includes("pregabalina")) {
            const libreEnServicio = servicioActual === "uci" || servicioActual === "uti" || servicioActual === "ucm";
            if (!libreEnServicio && !esPacienteOncologico) {
                protocolo = { especialidad: "Oncología / Equipo Médico", medicos: ["Equipo Médico", "Médico Tratante"] };
                tipoRestriccion = "PREGABALINA";
            }
        }
        else if (nombreMed.includes("hierro 100") || nombreMed.includes("baclofeno") || nombreMed.includes("banatrol")) {
            if (!(nombreMed.includes("hierro 100") && esFallaRenal)) {
                protocolo = { especialidad: "Orden de Compra Requerida", medicos: [] };
                tipoRestriccion = "ORDEN_COMPRA";
            }
        }

        if (protocolo) {
            firmasActivas.add(firmaRestringido);

            // 1. REVISAR SI YA ESTÁ ACEPTADO EN MEMORIA O EN CUALQUIER OTRA FILA DEL MISMO FÁRMACO
            let registroExistente = window.medicamentosPendientes[firmaRestringido];
            if (!registroExistente || registroExistente.estado !== "ACEPTADO") {
                const keyPrevia = Object.keys(window.medicamentosPendientes).find(
                    k => window.medicamentosPendientes[k]?.medicamento === nombreMed && window.medicamentosPendientes[k]?.estado === "ACEPTADO"
                );
                if (keyPrevia) registroExistente = window.medicamentosPendientes[keyPrevia];
            }

            let estadoActual = registroExistente?.estado || "";
            let memoriaOC = registroExistente?.diasOC || 0;
            let medicoAutorizador = registroExistente?.medicoAutorizador || "";

            // 2. BLINDAJE VISUAL: Si la celda de la grilla ya dice AUTORIZADO, forzar estado ACEPTADO
            if (celdaAlerta.value.includes("AUTORIZADO")) {
                estadoActual = "ACEPTADO";
            }

            // 3. VERIFICAR ETIQUETA [OC:XX] EN POSOLOGÍA
            let matchOC = posoTexto.match(/\[OC:\s*(\d+)\]/i);
            if (matchOC && tipoRestriccion === "ORDEN_COMPRA") {
                estadoActual = "ACEPTADO";
                memoriaOC = parseInt(matchOC[1]);
            }

            // SI YA ESTÁ ACEPTADO, EVITAR CUALQUIER ALERTA O MODAL
            if (estadoActual === "ACEPTADO") {
                window.medicamentosPendientes[firmaRestringido] = {
                    estado: "ACEPTADO",
                    rowId,
                    medicamento: nombreMed,
                    especialidad: protocolo.especialidad,
                    medicos: protocolo.medicos,
                    tipo: tipoRestriccion,
                    diasOC: memoriaOC,
                    medicoAutorizador: medicoAutorizador
                };
                window.alertasEmitidas.add(firmaRestringido);
                celdaAlerta.classList.remove("alerta-interaccion");
                if (!celdaAlerta.classList.contains("alerta-sobredosis")) {
                    celdaAlerta.value = "✅ AUTORIZADO";
                    celdaAlerta.style.color = "var(--accent-green)";
                }
                requiereActualizarSidebar = true;
                return; // <-- Salta esta fila por completo, está blindada
            }

            // SI NO ESTÁ ACEPTADO, EVALUAR ESTADOS PENDIENTE O NUEVA ALERTA
            if (!estadoActual || estadoActual === "ESPERANDO_DECISION") {
                window.medicamentosPendientes[firmaRestringido] = {
                    estado: "ESPERANDO_DECISION",
                    rowId,
                    medicamento: nombreMed,
                    especialidad: protocolo.especialidad,
                    medicos: protocolo.medicos,
                    tipo: tipoRestriccion
                };
                celdaAlerta.classList.add("alerta-interaccion");
                if (!celdaAlerta.classList.contains("alerta-sobredosis")) {
                    celdaAlerta.value = tipoRestriccion === "ALBUMINA" ? "⚠️ EXTENSIÓN" : "⚠️ RESTRINGIDO";
                    celdaAlerta.style.color = "#ff9800";
                }
                if (!window.isCargandoPerfil && !window.alertasEmitidas.has(firmaRestringido) && !document.getElementById("modal-overlay").classList.contains("show")) {
                    window.alertasEmitidas.add(firmaRestringido);
                    window.mostrarModalRestringido(firmaRestringido);
                }
            } else if (estadoActual === "PENDIENTE") {
                window.alertasEmitidas.add(firmaRestringido);
                celdaAlerta.classList.add("alerta-interaccion");
                celdaAlerta.value = "⏳ PENDIENTE QF";
                celdaAlerta.style.color = "#ff9800";
                requiereActualizarSidebar = true;
            } else if (estadoActual === "RECHAZADO") {
                window.alertasEmitidas.add(firmaRestringido);
                celdaAlerta.classList.remove("alerta-interaccion");
                celdaAlerta.classList.add("alerta-sobredosis");
                celdaAlerta.value = "❌ RECHAZADO QF";
                celdaAlerta.style.color = "var(--accent-red)";
                window.medicamentosPendientes[firmaRestringido] = {
                    estado: "RECHAZADO",
                    rowId,
                    medicamento: nombreMed,
                    especialidad: protocolo.especialidad,
                    medicos: protocolo.medicos,
                    tipo: tipoRestriccion,
                    observacionQF: registroExistente?.observacionQF || "No autorizado por QF"
                };
                requiereActualizarSidebar = true;
            }
        }
    });

    for (let firma in window.medicamentosPendientes) {
        if (!firmasActivas.has(firma)) delete window.medicamentosPendientes[firma];
    }
    let idCamaFallback = ((document.getElementById("servicio").value || "sin") + "_" + (document.getElementById("cama").value || "sincama")).toLowerCase().replace(/\s+/g, '_');
    let rutAct = document.getElementById("rut").value.trim() || idCamaFallback;
    localStorage.setItem("pendientes_" + rutAct, JSON.stringify(window.medicamentosPendientes));
    localStorage.setItem("pendientes_" + idCamaFallback, JSON.stringify(window.medicamentosPendientes));
    if (requiereActualizarSidebar) window.actualizarSidebarPendientes();
};

window.actualizarSidebarPendientes = function () {
    const contenedor = document.getElementById("sidebar-saldos-content");
    if (!contenedor) return;
    let htmlPendientes = ""; let hayEspeciales = false;

    for (let firma in window.medicamentosPendientes) {
        const med = window.medicamentosPendientes[firma];
        if (med.estado === "PENDIENTE" || med.estado === "ACEPTADO" || med.estado === "RECHAZADO") {
            hayEspeciales = true;
            let isAceptado = med.estado === "ACEPTADO";
            let isRechazado = med.estado === "RECHAZADO";
            let colorBorde = isAceptado ? "var(--accent-green)" : (isRechazado ? "var(--accent-red)" : "#ff9800");
            let bgFondo = isAceptado ? "rgba(0, 230, 118, 0.05)" : (isRechazado ? "rgba(255, 82, 82, 0.08)" : "rgba(255, 152, 0, 0.05)");
            let badgeColor = isAceptado ? "var(--accent-green)" : (isRechazado ? "var(--accent-red)" : "#ff9800");
            let textoBadge = isAceptado ? "AUTORIZADO" : (isRechazado ? "RECHAZADO QF" : "PENDIENTE QF");
            let textoFooter = isAceptado
                ? `Aprobado: ${med.medicoAutorizador || med.especialidad || 'Especialista'}`
                : (isRechazado ? `Motivo QF: <b>${med.observacionQF || 'Sin autorización'}</b>` : `Enviado a visación QF`);

            if (med.tipo === "ORDEN_COMPRA" && isAceptado) {
                textoFooter = `Orden de Compra: <b>${med.diasOC || 0} días</b> autorizados`;
            }

            let botonAccion = !isAceptado
                ? `<button onclick="mostrarModalRestringido('${firma}')" style="background: #ff9800; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 10px; font-weight: bold; cursor: pointer;">RESOLVER</button>`
                : `<span class="material-icons-round" style="color:var(--accent-green); font-size:18px;">check_circle</span>`;

            htmlPendientes += `
              <div class="nutricion-item" style="border-left: 4px solid ${colorBorde}; display:block; background: ${bgFondo}; margin-bottom: 15px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span class="nutricion-info" style="text-transform:uppercase;">${med.medicamento}</span>
                    <span class="badge" style="background:${badgeColor}; color:white; font-size:9px; padding:3px 6px; border-radius:4px;">${textoBadge}</span>
                </div>
                <div style="margin-top: 10px; display:flex; justify-content:space-between; align-items:flex-end;">
                    <span style="font-size:11px; color:var(--text-muted);">${textoFooter}</span>
                    ${botonAccion}
                </div>
              </div>`;
        }
    }
    const divExistente = document.getElementById("panel-pendientes");
    if (divExistente) divExistente.remove();
    if (hayEspeciales) {
        const divEnv = document.createElement("div");
        divEnv.id = "panel-pendientes";
        divEnv.innerHTML = htmlPendientes;
        contenedor.insertBefore(divEnv, contenedor.firstChild);
    }
};

// ============================================================================
// 9. MODALES DE SEGURIDAD CLÍNICA Y GESTIÓN DE CAMAS
// ============================================================================
window.mostrarModalAlerta = function (medicamento, mensaje) {
    document.getElementById("modal-badge-tipo").textContent = "SOBREDOSIS";
    document.getElementById("modal-badge-tipo").style.background = "var(--accent-red)";
    document.querySelector(".modal-header .material-icons-round").textContent = "report_problem";
    document.querySelector(".modal-header .material-icons-round").style.color = "var(--accent-red)";
    document.getElementById("modal-titulo-principal").textContent = "ALERTA DE SEGURIDAD FARMACOLÓGICA";
    document.getElementById("modal-mensaje").innerHTML = `<b>Fármaco:</b> ${medicamento.toUpperCase()}<br><br><b>Consecuencia Clínica:</b><br>${mensaje}`;
    const overlay = document.getElementById("modal-overlay");
    overlay.style.display = "flex"; overlay.offsetHeight; overlay.classList.add("show");
};

window.mostrarModalAlergia = function (medicamento, alergia, esCruce) {
    document.getElementById("modal-badge-tipo").textContent = esCruce ? "ALERGIA CRUZADA" : "ALERGIA DETECTADA";
    document.getElementById("modal-badge-tipo").style.background = "#d93025";
    document.querySelector(".modal-header .material-icons-round").textContent = "dangerous";
    document.querySelector(".modal-header .material-icons-round").style.color = "#d93025";
    document.getElementById("modal-titulo-principal").textContent = "CONTRAINDICACIÓN CLÍNICA";
    let motivo = esCruce ? `El paciente es alérgico a la familia de las <b>${alergia.toUpperCase()}</b>.` : `El paciente registra alergia a <b>${alergia.toUpperCase()}</b>.`;
    document.getElementById("modal-mensaje").innerHTML = `<b style="color:#d93025;">Fármaco Indicado:</b> ${medicamento.toUpperCase()}<br><br><b>Peligro Clínico:</b><br>${motivo}<br>Se requiere autorización médica directa.`;
    document.getElementById("btn-aceptar-dosis").textContent = "AUTORIZAR ALERGIA";
    const overlay = document.getElementById("modal-overlay");
    overlay.style.display = "flex"; overlay.offsetHeight; overlay.classList.add("show");
};

window.mostrarModalInteraccion = function (alerta) {
    document.getElementById("modal-badge-tipo").textContent = "INTERACCIÓN " + (alerta.nivel || "CRÍTICA");
    document.getElementById("modal-badge-tipo").style.background = "#ff9800";
    document.querySelector(".modal-header .material-icons-round").textContent = "compare_arrows";
    document.querySelector(".modal-header .material-icons-round").style.color = "#ff9800";
    document.getElementById("modal-titulo-principal").textContent = "CRUCE PELIGROSO DETECTADO";
    document.getElementById("modal-mensaje").innerHTML = `<b style="color:#ff9800;">Fármacos:</b> ${alerta.medA} + ${alerta.medB}<br><br><b>Consecuencia Clínica:</b><br>${alerta.mensaje}`;
    const overlay = document.getElementById("modal-overlay");
    overlay.style.display = "flex"; overlay.offsetHeight; overlay.classList.add("show");
};

window.mostrarModalRestringido = function (firma) {
    const data = window.medicamentosPendientes[firma];
    if (!data) return;
    document.getElementById("modal-badge-tipo").textContent = data.tipo === "ALBUMINA" ? "PROTOCOLO DE EXTENSIÓN" : "USO RESTRINGIDO";
    document.getElementById("modal-badge-tipo").style.background = "#ff9800";
    document.querySelector(".modal-header .material-icons-round").textContent = "lock";
    document.querySelector(".modal-header .material-icons-round").style.color = "#ff9800";
    document.getElementById("modal-titulo-principal").textContent = "MEDICAMENTO SUJETO A PROTOCOLO";

    const contenedorMensaje = document.getElementById("modal-mensaje");
    if (data.tipo === "ORDEN_COMPRA") {
        contenedorMensaje.innerHTML = `<b style="color:#ff9800;">Fármaco:</b> ${data.medicamento.toUpperCase()}<br><br>Requiere el ingreso de una <b>Orden de Compra (OC)</b> vigente. Indique abajo por cuántos días está autorizada.`;
    } else {
        contenedorMensaje.innerHTML = `<b style="color:#ff9800;">Fármaco:</b> ${data.medicamento.toUpperCase()}<br><br>Requiere autorización exclusiva por <b>${data.especialidad}</b>.`;
    }

    const panelDoctor = document.querySelector(".modal-doctor-panel");
    if (data.tipo === "ORDEN_COMPRA") {
        panelDoctor.innerHTML = `
            <label style="color: var(--accent-blue); text-align: center;">Duración de la Orden de Compra (Días Autorizados)</label>
            <div class="modal-row-inputs" style="justify-content: center;">
                <input type="number" id="modal-diasOC" placeholder="Ej: 30" min="1" autocomplete="off" style="text-align: center; font-size: 24px; max-width: 150px; border-bottom: 2px solid var(--accent-green);">
            </div>`;
        document.getElementById("btn-aceptar-dosis").textContent = "REGISTRAR OC";
    } else {
        panelDoctor.innerHTML = `
            <label>Médico que Autoriza</label>
            <div class="modal-row-inputs">
                <input type="text" id="modal-medNombre" list="medicosList" placeholder="Escriba nombre del médico..." onchange="autoCompletarRut()" autocomplete="off">
                <input type="text" id="modal-medRut" placeholder="RUT del médico">
            </div>
            <datalist id="medicosList"></datalist>`;
        const dlMedicos = document.getElementById("medicosList");
        (data.medicos.length > 0 ? data.medicos : window.medicosData.map(m => m.nombre)).forEach(m => dlMedicos.appendChild(new Option(m, m)));
        document.getElementById("btn-aceptar-dosis").textContent = "AUTORIZAR";
    }

    let btnPendiente = document.getElementById("btn-dejar-pendiente");
    if (!btnPendiente) {
        btnPendiente = document.createElement("button");
        btnPendiente.id = "btn-dejar-pendiente";
        btnPendiente.className = "btn-entendido modal-btn";
        btnPendiente.style.cssText = "background: rgba(255, 193, 7, 0.15) !important; border: 1px solid #ffc107 !important; color: #ffc107 !important; margin: 0 10px; font-weight: 900;";
        const accionesModal = document.querySelector("#modal-overlay .modal-actions");
        if (accionesModal) accionesModal.insertBefore(btnPendiente, accionesModal.querySelector(".btn-entendido"));
    }
    btnPendiente.textContent = "DEJAR PENDIENTE (ENVIAR A QF)";
    btnPendiente.style.display = "block";
    btnPendiente.onclick = async function () {
        window.medicamentosPendientes[firma].estado = "PENDIENTE";
        const rowId = firma.split('|')[0];
        const filaUI = document.querySelector(`tr[data-row="${rowId}"]`);
        if (filaUI) {
            const inputs = filaUI.querySelectorAll("input");
            inputs[4].classList.add("alerta-interaccion");
            inputs[4].value = "⏳ PENDIENTE QF";
            inputs[4].style.color = "#ff9800";
            // Asegurar que no queden unidades sin autorizar en el día activo
            let colActiva = 0;
            const headersF = document.querySelectorAll(".header-fecha");
            for (let i = 0; i < 10; i++) { if (headersF[i].value.trim() !== "") colActiva = i; }
            if (inputs[5 + colActiva] && inputs[5 + colActiva].dataset.manual !== "true") {
                inputs[5 + colActiva].value = "";
                window.syncCheckUI(inputs[5 + colActiva]);
            }
        }
        let idCamaFallback = ((document.getElementById("servicio").value || "sin") + "_" + (document.getElementById("cama").value || "sincama")).toLowerCase().replace(/\s+/g, '_');
        let rutAct = document.getElementById("rut").value.trim() || idCamaFallback;
        localStorage.setItem("pendientes_" + rutAct, JSON.stringify(window.medicamentosPendientes));
        localStorage.setItem("pendientes_" + idCamaFallback, JSON.stringify(window.medicamentosPendientes));

        window.actualizarSidebarPendientes();
        window.resetearCerrarModal();
        window.programarAutoguardado();

        await window.enviarSolicitudVisacionQF(firma);
    };

    window.tipoAlertaActual = "RESTRINGIDO";
    window.filaAlertaActiva = firma;
    const overlay = document.getElementById("modal-overlay");
    overlay.style.display = "flex"; overlay.offsetHeight; overlay.classList.add("show");
};

window.resetearCerrarModal = function () {
    const overlay = document.getElementById("modal-overlay");
    overlay.classList.remove("show");
    setTimeout(() => { overlay.style.display = "none"; }, 300);

    const panelDoctor = document.querySelector(".modal-doctor-panel");
    if (panelDoctor) {
        panelDoctor.innerHTML = `
            <label>Médico que Autoriza (Buscador Columnas AU/AV)</label>
            <div class="modal-row-inputs">
                <input type="text" id="modal-medNombre" list="medicosList" placeholder="Escriba nombre del médico..." onchange="autoCompletarRut()" autocomplete="off">
                <input type="text" id="modal-medRut" placeholder="RUT del médico">
            </div>
            <datalist id="medicosList"></datalist>`;
    }
    const dlMedicos = document.getElementById("medicosList");
    if (dlMedicos && window.medicosData) window.medicosData.forEach(m => dlMedicos.appendChild(new Option(m.nombre, m.nombre)));

    document.getElementById("btn-aceptar-dosis").textContent = "DOSIS ACEPTADA";
    document.getElementById("btn-aceptar-dosis").disabled = false;
    const btnPendiente = document.getElementById("btn-dejar-pendiente");
    if (btnPendiente) btnPendiente.style.display = "none";
};

window.autoCompletarRut = function () {
    const inputMed = document.getElementById("modal-medNombre");
    if (!inputMed) return;
    const nombre = inputMed.value.toUpperCase();
    if (window.medicosData) {
        const encontrado = window.medicosData.find(m => m.nombre.toUpperCase() === nombre);
        if (encontrado && document.getElementById("modal-medRut")) {
            document.getElementById("modal-medRut").value = encontrado.rut;
        }
    }
};

document.getElementById("btn-aceptar-dosis").onclick = function () {
    const inputNombre = document.getElementById("modal-medNombre");
    const nombreMed = inputNombre ? inputNombre.value.trim().toUpperCase() : "";

    if (window.tipoAlertaActual !== "RESTRINGIDO" || (window.tipoAlertaActual === "RESTRINGIDO" && window.medicamentosPendientes[window.filaAlertaActiva]?.tipo !== "ORDEN_COMPRA")) {
        if (!nombreMed) { alert("⚠️ Ingrese el médico que autoriza."); return; }
    }

    if (window.tipoAlertaActual === "SOBREDOSIS") {
        const filaUI = document.querySelector(`tr[data-row="${window.filaAlertaActiva}"]`);
        if (filaUI) {
            let inputs = filaUI.querySelectorAll("input");
            inputs[4].classList.remove("alerta-sobredosis");
            inputs[4].value = "✅ VAL."; inputs[4].style.color = "var(--accent-green)";
            window.sobredosisValidadas.add(`${window.filaAlertaActiva}|${inputs[0].value.trim().toUpperCase()}`);
        }
    } else if (window.tipoAlertaActual === "INTERACCION" && window.datosInteraccionActiva) {
        let c1 = window.datosInteraccionActiva.m1.celdaAlerta;
        let c2 = window.datosInteraccionActiva.m2.celdaAlerta;
        c1.classList.remove("alerta-interaccion"); c2.classList.remove("alerta-interaccion");
        c1.value = "✅ AUTORIZADO"; c2.value = "✅ AUTORIZADO";
        c1.style.color = "var(--accent-green)"; c2.style.color = "var(--accent-green)";
        const firmaCruce = [window.datosInteraccionActiva.m1.nombreCompleto, window.datosInteraccionActiva.m2.nombreCompleto].sort().join("|");
        window.interaccionesValidadas.add(firmaCruce);
    } else if (window.tipoAlertaActual === "ALERGIA") {
        const filaUI = document.querySelector(`tr[data-row="${window.filaAlertaActiva}"]`);
        if (filaUI) {
            let inputResultado = filaUI.querySelectorAll("input")[4];
            inputResultado.classList.remove("alerta-alergia", "alerta-sobredosis");
            inputResultado.value = "✅ AUTORIZADO";
            inputResultado.style.color = "var(--accent-green)";
            if (inputResultado.nextElementSibling) inputResultado.nextElementSibling.style.display = "none";
        }
    } else if (window.tipoAlertaActual === "RESTRINGIDO") {
        const firma = window.filaAlertaActiva;
        const pendingData = window.medicamentosPendientes[firma];
        const rowId = firma.split('|')[0];
        const filaUI = document.querySelector(`tr[data-row="${rowId}"]`);

        if (pendingData.tipo === "ORDEN_COMPRA") {
            const inputOC = document.getElementById("modal-diasOC");
            if (!inputOC || !inputOC.value || parseInt(inputOC.value) <= 0) {
                alert("⚠️ Ingrese una cantidad de días válida para la Orden de Compra.");
                return;
            }
            let limite = parseInt(inputOC.value);
            pendingData.diasOC = limite;
            if (filaUI) {
                const posoInput = filaUI.querySelectorAll("input")[3];
                posoInput.value = posoInput.value.replace(/\s*\[OC:\s*\d+\]/ig, "") + ` [OC:${limite}]`;
            }
        }
        pendingData.estado = "ACEPTADO";
        pendingData.medicoAutorizador = nombreMed || "Autorizado en Sala";

        let llaveLocal = window.obtenerLlaveMaestraPaciente ? window.obtenerLlaveMaestraPaciente() : (document.getElementById("rut").value.trim() || "sin_rut");
        localStorage.setItem("pendientes_" + llaveLocal, JSON.stringify(window.medicamentosPendientes));

        if (filaUI) {
            let inputs = filaUI.querySelectorAll("input");
            inputs[4].classList.remove("alerta-interaccion");
            inputs[4].value = "✅ AUTORIZADO"; inputs[4].style.color = "var(--accent-green)";
            inputs[3].dispatchEvent(new Event("change", { bubbles: true }));
        }
        window.actualizarSidebarPendientes();

        // Si estaba enviado al QF como pendiente y el TENS lo resolvió directo en el perfil, retirarlo en vivo de la bandeja del QF
        if (typeof window.limpiarSolicitudVisacionPorResolucionLocal === "function") {
            window.limpiarSolicitudVisacionPorResolucionLocal(rowId, pendingData.medicamento);
        }
    }

    window.resetearCerrarModal();
    window.programarAutoguardado();
};

// ============================================================================
// 10. ESCUCHADOR UNIFICADO DE LA GRILLA (VALIDACIÓN ESTRICTA + DEDUCCIÓN)
// ============================================================================
document.getElementById("grillaFila").addEventListener("change", function (e) {
    const celdaModificada = e.target;
    if (celdaModificada.tagName !== "INPUT") return;

    const fila = celdaModificada.closest("tr");
    const inputs = fila.querySelectorAll("input");
    const colIndex = Array.from(inputs).indexOf(celdaModificada);

    if (colIndex >= 5) {
        celdaModificada.dataset.manual = "true";
        window.actualizarSaldosYSidebar();
        window.programarAutoguardado();
        return;
    } else if (colIndex >= 0 && colIndex <= 3) {
        for (let d = 5; d < inputs.length; d++) { if (inputs[d]) delete inputs[d].dataset.manual; }
    }

    const rowId = fila.dataset.row;
    let valorActual = celdaModificada.value.trim();
    let listId = celdaModificada.getAttribute("data-lista");

    // Rescate de etiqueta [OC:XX]
    let tagOC = "";
    if (listId === "posologias") {
        const matchTag = valorActual.match(/(\s*\[OC:\s*\d+\])/i);
        if (matchTag) {
            tagOC = matchTag[1];
            valorActual = valorActual.replace(tagOC, "").trim();
        }
        if (/^\d+$/.test(valorActual)) {
            valorActual += "h";
            celdaModificada.value = valorActual + tagOC;
        }
    }

    // Autolimpieza si borran el fármaco (ahora limpia hasta el último día infinito)
    const celdaResultado = inputs[4];
    const contenedorAlerta = fila.querySelector(".mensaje-reaccion");
    if (!inputs[0].value.trim()) {
        if (inputs[1]) inputs[1].value = "";
        if (inputs[2]) inputs[2].value = "";
        if (inputs[3]) inputs[3].value = "";
        celdaResultado.value = "";
        celdaResultado.classList.remove("alerta-sobredosis", "alerta-interaccion", "alerta-alergia");
        if (contenedorAlerta) contenedorAlerta.style.display = "none";
        for (let d = 5; d < inputs.length; d++) {
            if (inputs[d]) {
                inputs[d].value = "";
                window.syncCheckUI(inputs[d]);
            }
        }
        if (typeof window.limpiarSolicitudVisacionPorResolucionLocal === "function") {
            window.limpiarSolicitudVisacionPorResolucionLocal(rowId, "");
        }
        window.actualizarSaldosYSidebar();
        window.escanearInteraccionesGlobales();
        window.escanearAlergias();
        window.escanearRestringidos();
        window.programarAutoguardado();
        return;
    }

    // Conversión automática de unidades de masa (ej: 330 mg -> 0.33 g en Cefotaxima 1 g; 1 g -> 1000 mg en Paracetamol 500 mg)
    if (listId === "dosis" && valorActual !== "" && inputs[0].value.trim() !== "") {
        const conv = window.convertirUnidadDosisAlFarmaco(inputs[0].value, valorActual, inputs[1].value, inputs[3].value);
        if (conv.convertido) {
            valorActual = conv.valorFinal;
            celdaModificada.value = conv.valorFinal;
            window.resaltarConversionDosis(celdaModificada, inputs[0].value.trim(), conv);
        }
    }

    // Validación y deducción inteligente de unidades
    if (valorActual !== "" && listId && window.datosGlobales) {
        let arrayOpciones = window.datosGlobales[listId] ? [...window.datosGlobales[listId]] : [];
        if (listId === "dosis") {
            arrayOpciones = window.generarOpcionesDosisInteligentes(inputs[0].value, inputs[1].value, arrayOpciones);
        }

        if (arrayOpciones.length > 0) {
            const valorSinTildes = window.quitarTildes(valorActual.toLowerCase());
            // En dosis numéricas exigir coincidencia exacta para no confundir "50 mg" con "250 mg" o "5 g" con "0.5 g"
            const esDosisNumerica = listId === "dosis" && /\d/.test(valorSinTildes);
            let coincidencia = arrayOpciones.find(opt => window.quitarTildes(opt.toLowerCase()) === valorSinTildes);
            if (!coincidencia && !esDosisNumerica) {
                coincidencia = arrayOpciones.find(opt => window.quitarTildes(opt.toLowerCase()).startsWith(valorSinTildes)) ||
                    arrayOpciones.find(opt => window.quitarTildes(opt.toLowerCase()).includes(valorSinTildes));
            }

            if (coincidencia) {
                celdaModificada.value = coincidencia + tagOC;
            } else if (listId === "dosis") {
                let valorLimpio = valorActual.replace(/,/g, '.').trim();
                if (/^[\d.]+$/.test(valorLimpio)) {
                    const nombreMed = inputs[0].value.toLowerCase();
                    let unidadDeducida = "mg";
                    const inhaladores = ["salbutamol", "ipratropio", "budesonida", "formoterol", "fluticasona", "brexotide", "tiotropio", "olodaterol"];
                    const esNutricionOSuero = ["fresubin", "ensure", "osmolite", "survimed", "diben", "peptamen", "glucerna", "jevity", "smofkabiven", "smoflipid", "suero", "nacl", "sodio cloruro", "glucosa", "ringer", "sodio bicarbonato 2/3 molar 250 ml"].some(n => nombreMed.includes(n));
                    let esLiquidoOral = Object.keys(DB_LIQUIDOS).some(k => window.quitarTildes(nombreMed).includes(window.quitarTildes(k.toLowerCase())));
                    let esSobre = ["saccharomyces", "rehsal", "polietilenglicol", "banatrol"].some(s => nombreMed.includes(s));
                    const esOftalmico = ["cloramfenicol", "lagrima", "lágrima", "pilocarpina", "proparacaina", "proparacaína", "dorzolamida", "latanoprost", "tobramicina"].some(s => nombreMed.includes(s));
                    const esGotaOral = ["ferroso sulfato 125", "sulfato ferroso 125", "zinc", "tramadol", "vitamina acd", "acd", "biogaia", "risperidona 1 mg/ml"].some(s => nombreMed.includes(s));
                    const esDFC = /\bdfc\s*[12]?\b/i.test(nombreMed) || nombreMed.includes("dosis fija combinada");
                    const esPomada = ["nistatina 10", "mometasona", "clotrimazol", "mupirocina", "hidrocortisona 1%", "crema", "pomada", "unguento", "fleet", "enema"].some(s => nombreMed.includes(s)) || inputs[1].value.toLowerCase() === "top";

                    if (inhaladores.some(inh => nombreMed.includes(inh))) unidadDeducida = "puff";
                    else if (esDFC) unidadDeducida = "comp";
                    else if (esPomada) { valorLimpio = "Aplicar"; unidadDeducida = ""; }
                    else if (esOftalmico || esGotaOral) unidadDeducida = parseFloat(valorLimpio) > 1 ? "gotas" : "gota";
                    else if (esSobre) unidadDeducida = parseFloat(valorLimpio) > 1 ? "sobres" : "sobre";

                    if (inhaladores.some(inh => nombreMed.includes(inh))) unidadDeducida = "puff";
                    else if (esPomada) { valorLimpio = "Aplicar"; unidadDeducida = ""; }
                    else if (esOftalmico || esGotaOral) unidadDeducida = parseFloat(valorLimpio) > 1 ? "gotas" : "gota";
                    else if (esSobre) unidadDeducida = parseFloat(valorLimpio) > 1 ? "sobres" : "sobre";
                    else if (esLiquidoOral || esNutricionOSuero) unidadDeducida = "ml";
                    else if (nombreMed.includes("heparina") || nombreMed.includes("insulina")) unidadDeducida = "UI";
                    else {
                        const matchBase = nombreMed.match(/(\d+(?:\.\d+)?)\s*(mcg|mg|g|ui|u|meq)(?:\b|\/|-|$)/i);
                        if (matchBase) {
                            let u = matchBase[2].toLowerCase();
                            unidadDeducida = (u === "ui" || u === "u") ? "UI" : u;
                        }
                    }
                    celdaModificada.value = (valorLimpio + " " + unidadDeducida).trim();
                }
            } else {
                celdaModificada.value = "";
                celdaModificada.style.borderBottom = "2px solid var(--accent-red)";
                setTimeout(() => celdaModificada.style.borderBottom = "none", 1500);
                return;
            }
        }
    }

    // Si la celda modificada fue el nombre del medicamento, autocompletar su vía y ajustar unidad si ya había dosis
    if (listId === "nombres" && inputs[0].value.trim() !== "") {
        window.autocompletarViaDesdeCatalogo(inputs[0]);
        if (inputs[2] && inputs[2].value.trim() !== "") {
            const convCambioMed = window.convertirUnidadDosisAlFarmaco(inputs[0].value, inputs[2].value, inputs[1].value, inputs[3].value);
            if (convCambioMed.convertido) {
                inputs[2].value = convCambioMed.valorFinal;
                window.resaltarConversionDosis(inputs[2], inputs[0].value.trim(), convCambioMed);
            }
        }
    }

    const medTexto = inputs[0].value.trim();
    const viaTexto = inputs[1].value.trim();
    const dosisTexto = inputs[2].value.trim();
    const posoTexto = inputs[3].value.trim();

    if (medTexto && posoTexto) {
        let colActiva = 0;
        const headersF = document.querySelectorAll(".header-fecha");
        for (let i = 0; i < headersF.length; i++) { if (headersF[i].value.trim() !== "") colActiva = i; }

        const diasADespachar = window.obtenerFactorDespachoActivo();
        let totalDiarioUnidades = window.calcularDosisFila(medTexto, viaTexto, dosisTexto, posoTexto, diasADespachar, rowId);

        if (totalDiarioUnidades !== "") {
            let limiteColumnas = colActiva + 1;
            for (let d = colActiva; d < limiteColumnas; d++) {
                if (d >= headersF.length) break;
                let celdaDia = inputs[5 + d];
                if (celdaDia && celdaDia.dataset.manual !== "true" && (celdaDia.value === "" || !isNaN(celdaDia.value))) {
                    celdaDia.value = totalDiarioUnidades;
                    celdaDia.style.color = "var(--text-main)";
                    celdaDia.style.fontWeight = "900";
                    window.syncCheckUI(celdaDia);
                }
            }
            for (let d = limiteColumnas; d < headersF.length; d++) {
                if (inputs[5 + d] && inputs[5 + d].dataset.manual !== "true") {
                    inputs[5 + d].value = "";
                    window.syncCheckUI(inputs[5 + d]);
                }
            }
        }

        window.evaluarCDSSLocal(fila, medTexto, posoTexto, totalDiarioUnidades, dosisTexto, false);
        window.actualizarSaldosYSidebar();
        window.escanearInteraccionesGlobales();
        window.escanearAlergias();
        window.escanearRestringidos();

        // 🌟 Si el paciente va en el Día 11 o superior, desliza la vista automáticamente al final para ver el cálculo
        if (colActiva >= 10) window.deslizarGrillaAlFinal();
    }
    window.programarAutoguardado();
});

// ============================================================================
// 11. NAVEGACIÓN POR TECLADO (ENTER, TAB, FLECHAS) Y NORMALIZACIÓN DE TEXTO
// ============================================================================
// Navegación Enter en menú flotante y salto automático de celda
document.addEventListener("keydown", function (e) {
    const menuFlotante = document.getElementById("menu-flotante");
    if (menuFlotante && menuFlotante.style.display === "block") {
        const items = menuFlotante.querySelectorAll("div");

        if (e.key === "ArrowDown") {
            e.preventDefault();
            window.opcionResaltadaIndex = (window.opcionResaltadaIndex + 1) % items.length;
            window.actualizarResaltado();
        }
        else if (e.key === "ArrowUp") {
            e.preventDefault();
            window.opcionResaltadaIndex = (window.opcionResaltadaIndex - 1 + items.length) % items.length;
            window.actualizarResaltado();
        }
        else if (e.key === "Enter" || e.key === "Tab") {
            if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); }
            const indexFinal = window.opcionResaltadaIndex > -1 ? window.opcionResaltadaIndex : 0;
            if (items[indexFinal]) window.seleccionarOpcion(items[indexFinal].textContent);

            if (e.key === "Enter" && window.inputActivo) {
                const td = window.inputActivo.closest("td");
                const tr = window.inputActivo.closest("tr");
                if (td && tr) {
                    const colIndexActual = Array.from(tr.children).indexOf(td);
                    if (colIndexActual === 3) {
                        const nextRow = tr.nextElementSibling;
                        if (nextRow) {
                            const nextInput = nextRow.children[0].querySelector("input");
                            if (nextInput) setTimeout(() => nextInput.focus(), 50);
                        }
                    } else if (colIndexActual >= 0 && colIndexActual <= 2) {
                        // Si estábamos en Fármaco (col 0) y la Vía (col 1) ya se autocompletó sola, saltar directo a Dosis (col 2)
                        let destinoCol = colIndexActual + 1;
                        if (colIndexActual === 0) {
                            const inpVia = tr.children[1]?.querySelector("input");
                            if (inpVia && inpVia.value.trim() !== "") destinoCol = 2;
                        }
                        const nextTd = tr.children[destinoCol];
                        const nextInput = nextTd?.querySelector("input, select");
                        if (nextInput) setTimeout(() => nextInput.focus(), 50);
                    }
                }
            }
        }
        else if (e.key === "Escape") {
            menuFlotante.style.display = "none";
        }
    }
});

// Navegación Enter en Cabecera del Paciente
const inputsPaciente = document.querySelectorAll('#alergiaPaciente, .patient-grid input:not([tabindex="-1"]), .patient-grid select:not([tabindex="-1"])');
inputsPaciente.forEach((input, index) => {
    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            if (document.getElementById("menu-flotante").style.display === "block") return;
            e.preventDefault();
            const nextInput = inputsPaciente[index + 1];
            if (nextInput) {
                nextInput.focus();
            } else {
                const primerInputGrilla = document.querySelector('.med-grid tbody input');
                if (primerInputGrilla) primerInputGrilla.focus();
            }
        }
    });
});

// Navegación con Flechas y Enter en la Grilla Farmacológica
const tbodyGrilla = document.querySelector('.med-grid tbody');
if (tbodyGrilla) {
    tbodyGrilla.addEventListener('keydown', function (e) {
        const menuFlotanteVisible = document.getElementById("menu-flotante").style.display === "block";
        if (menuFlotanteVisible && (e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) return;

        const teclasNavegacion = ['Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        if (!teclasNavegacion.includes(e.key)) return;

        const currentInput = e.target;
        if (currentInput.tagName !== 'INPUT' && currentInput.tagName !== 'SELECT') return;

        const currentTd = currentInput.closest('td');
        const currentRow = currentTd.closest('tr');
        if (!currentTd || !currentRow) return;

        const cells = Array.from(currentRow.children);
        const colIndex = cells.indexOf(currentTd);

        if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prevRow = currentRow.previousElementSibling;
            if (prevRow) {
                const inputArriba = prevRow.children[colIndex].querySelector('input, select');
                if (inputArriba) { inputArriba.focus(); inputArriba.select(); }
            }
        }
        else if (e.key === 'ArrowDown') {
            e.preventDefault();
            const nextRow = currentRow.nextElementSibling;
            if (nextRow) {
                const inputAbajo = nextRow.children[colIndex].querySelector('input, select');
                if (inputAbajo) { inputAbajo.focus(); inputAbajo.select(); }
            }
        }
        else if (e.key === 'ArrowLeft') {
            if (currentInput.selectionStart === 0) {
                e.preventDefault();
                let prevCol = colIndex - 1;
                while (prevCol >= 0 && window.getComputedStyle(currentRow.children[prevCol]).display === 'none') prevCol--;
                if (prevCol >= 0) {
                    const inputIzq = currentRow.children[prevCol].querySelector('input, select');
                    if (inputIzq) { inputIzq.focus(); inputIzq.select(); }
                }
            }
        }
        else if (e.key === 'ArrowRight') {
            if (currentInput.selectionEnd === currentInput.value.length) {
                e.preventDefault();
                let nextCol = colIndex + 1;
                while (nextCol < cells.length && window.getComputedStyle(currentRow.children[nextCol]).display === 'none') nextCol++;
                if (nextCol < cells.length) {
                    const inputDer = currentRow.children[nextCol].querySelector('input, select');
                    if (inputDer) { inputDer.focus(); inputDer.select(); }
                }
            }
        }
        else if (e.key === 'Enter') {
            e.preventDefault();
            const nextRow = currentRow.nextElementSibling;
            if (colIndex >= 0 && colIndex <= 2) {
                const nextCell = cells[colIndex + 1];
                const nextInput = nextCell.querySelector('input, select');
                if (nextInput) nextInput.focus();
            }
            else if (colIndex === 3) {
                currentInput.blur();
                if (nextRow) {
                    const firstInputNextRow = nextRow.children[0].querySelector('input, select');
                    if (firstInputNextRow) setTimeout(() => firstInputNextRow.focus(), 10);
                }
            }
            else if (colIndex >= 5) {
                if (nextRow) {
                    const inputBelow = nextRow.children[colIndex].querySelector('input');
                    if (inputBelow) { inputBelow.focus(); inputBelow.select(); }
                }
            }
        }
    });
}

// Normalización de Paciente (MAYÚSCULAS) y Diagnóstico (Diccionario Clínico)
const inputPaciente = document.getElementById("paciente");
if (inputPaciente) {
    inputPaciente.addEventListener("blur", function () {
        if (this.value) {
            this.value = this.value.toUpperCase();
            window.programarAutoguardado();
        }
    });
}

const inputDiagnostico = document.getElementById("diagnostico");
if (inputDiagnostico) {
    inputDiagnostico.addEventListener("blur", function () {
        if (!this.value) return;
        const conectores = ["y", "e", "o", "u", "de", "del", "con", "sin", "por", "para", "en"];
        let corregido = this.value.split(/\s+/).map((palabraOriginal, index) => {
            let palabraLower = palabraOriginal.toLowerCase();
            if (dictDiagnosticos[palabraLower]) return dictDiagnosticos[palabraLower];
            if (/^(I{1,3}|IV|V|VI{1,3}|IX|X)$/i.test(palabraOriginal)) return palabraOriginal.toUpperCase();
            if (conectores.includes(palabraLower) && index > 0) return palabraLower;
            if (palabraOriginal === palabraOriginal.toUpperCase() && /[A-Z]/.test(palabraOriginal)) return palabraOriginal;
            if (palabraOriginal.length > 1) return palabraLower.charAt(0).toUpperCase() + palabraLower.slice(1);
            return palabraOriginal.toUpperCase();
        }).join(' ');
        this.value = corregido;
        window.escanearRestringidos();
        window.programarAutoguardado();
    });
}

// Auto-formateo de RUT en Login, Registro y Perfil
["loginRut", "regRut", "rut"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener("input", function () {
            let valor = this.value.replace(/[^0-9kK]/g, '').toUpperCase();
            this.value = valor.length > 1 ? valor.slice(0, -1) + '-' + valor.slice(-1) : valor;
        });
    }
});

document.getElementById("loginRut")?.addEventListener("keypress", e => { if (e.key === "Enter") document.getElementById("loginPin").focus(); });
document.getElementById("loginPin")?.addEventListener("keypress", e => { if (e.key === "Enter") window.intentarLogin(); });
document.getElementById("rut")?.addEventListener("blur", function () { window.validarRut(this); window.actualizarSaldosYSidebar(); });
document.getElementById("inputDias")?.addEventListener("change", function () {
    const selectHoras = document.getElementById("selectHorasDespacho");
    if (selectHoras && selectHoras.value !== "24") {
        selectHoras.value = "24";
        selectHoras.style.background = "rgba(64, 196, 255, 0.12)";
        selectHoras.style.color = "var(--accent-blue)";
        selectHoras.style.borderColor = "var(--accent-blue)";
    }
    document.querySelectorAll("#grillaFila tr").forEach(fila => {
        const poso = fila.querySelectorAll("input")[3];
        if (poso && poso.value.trim() !== "") poso.dispatchEvent(new Event("change", { bubbles: true }));
    });
});

document.getElementById("selectHorasDespacho")?.addEventListener("change", function () {
    const esParcial = this.value !== "24";
    const inputDias = document.getElementById("inputDias");
    if (esParcial && inputDias) inputDias.value = "1";

    // Cambiar color visual a naranja/ámbar cuando está en modo Turno Noche (6h, 8h, 12h) para alertar al operador
    this.style.background = esParcial ? "rgba(255, 152, 0, 0.2)" : "rgba(64, 196, 255, 0.12)";
    this.style.color = esParcial ? "#ff9800" : "var(--accent-blue)";
    this.style.borderColor = esParcial ? "#ff9800" : "var(--accent-blue)";

    document.querySelectorAll("#grillaFila tr").forEach(fila => {
        const poso = fila.querySelectorAll("input")[3];
        if (poso && poso.value.trim() !== "") poso.dispatchEvent(new Event("change", { bubbles: true }));
    });
});

// Sensores de autoguardado para campos de cabecera y alergia con Debounce
const camposCabecera = document.querySelectorAll("#rut, #paciente, #peso, #ficha, #genero, #fechaIngreso, #diagnostico, #alergiaPaciente, .header-fecha");
camposCabecera.forEach(campo => {
    campo.addEventListener("input", window.programarAutoguardado);
    campo.addEventListener("change", window.programarAutoguardado);
});

const inputAlergia = document.getElementById("alergiaPaciente");
if (inputAlergia) {
    let tempAlergia;
    inputAlergia.addEventListener("keyup", () => {
        clearTimeout(tempAlergia);
        tempAlergia = setTimeout(window.escanearAlergias, 800);
    });
    inputAlergia.addEventListener("change", window.escanearAlergias);
}

// ============================================================================
// 12. IMPRESIÓN SEGURA, SIDEBAR TABS Y GESTIÓN DE CAMAS (LIMPIEZA / TRASLADO)
// ============================================================================
window.imprimirSeguro = function () {
    // Quita el cursor del input activo para asegurar que el último texto digitado se fije
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        document.activeElement.blur();
    }
    // Disparo instantáneo: Ya no hay retraso esperando a la nube
    window.print();
};

window.imprimirPlantillaBlanco = function () {
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT')) {
        document.activeElement.blur();
    }

    // Activar máscara que oculta Servicio, Cama, Fecha dd/mm/aaaa y cualquier dato escrito en pantalla
    document.body.classList.add("modo-plantilla-blanca");

    window.print();

    // Restaurar la vista normal apenas se cierra la ventana de impresión
    setTimeout(() => {
        document.body.classList.remove("modo-plantilla-blanca");
    }, 500);
};

window.cambiarTabSidebar = function (pestana) {
    const tabSaldos = document.getElementById("tab-saldos");
    const tabTransito = document.getElementById("tab-transito");
    const contentSaldos = document.getElementById("sidebar-saldos-content");
    const contentTransito = document.getElementById("sidebar-transito-content");
    if (pestana === 'saldos') {
        tabSaldos.classList.add("active"); tabTransito.classList.remove("active");
        contentSaldos.style.display = "block"; contentTransito.style.display = "none";
    } else {
        tabTransito.classList.add("active"); tabSaldos.classList.remove("active");
        contentTransito.style.display = "block"; contentSaldos.style.display = "none";
    }
};

window.abrirModalGestion = function () {
    const pacienteActual = document.getElementById("paciente").value.trim();
    if (!pacienteActual) { alert("La cama actual está vacía. No hay paciente para gestionar."); return; }
    const selectServicios = document.getElementById("gestion-nuevo-servicio");
    selectServicios.innerHTML = '<option value="">Servicio Destino...</option>';
    if (window.datosGlobales && window.datosGlobales.servicios) {
        window.datosGlobales.servicios.forEach(s => selectServicios.appendChild(new Option(s, s)));
    }
    document.getElementById("gestion-nueva-cama").innerHTML = '<option value="">Seleccione Servicio Primero...</option>';
    document.getElementById("modal-gestion").style.display = "flex";
    setTimeout(() => document.getElementById("modal-gestion").classList.add("show"), 10);
};

window.cerrarModalGestion = function () {
    const modal = document.getElementById("modal-gestion");
    modal.classList.remove("show");
    setTimeout(() => {
        modal.style.display = "none";
        document.querySelectorAll(".gestion-card").forEach(c => c.classList.remove("activa"));
        document.getElementById("form-traslado").style.display = "none";
        document.getElementById("form-egreso").style.display = "none";
        document.getElementById("form-limpiar").style.display = "none";
        document.getElementById("btn-ejecutar-gestion").style.display = "none";
        window.accionGestionSeleccionada = "";
    }, 300);
};

window.seleccionarOpcionGestion = function (opcion) {
    window.accionGestionSeleccionada = opcion;
    const btnEjecutar = document.getElementById("btn-ejecutar-gestion");
    document.querySelectorAll(".gestion-card").forEach(c => c.classList.remove("activa"));
    document.getElementById("form-traslado").style.display = "none";
    document.getElementById("form-egreso").style.display = "none";
    document.getElementById("form-limpiar").style.display = "none";

    document.getElementById("card-" + opcion).classList.add("activa");
    btnEjecutar.style.display = "block";

    if (opcion === 'traslado') {
        document.getElementById("form-traslado").style.display = "block";
        btnEjecutar.innerText = "TRASLADAR PACIENTE";
        btnEjecutar.style.background = "var(--accent-blue)";
    } else if (opcion === 'transito') {
        btnEjecutar.innerText = "ENVIAR A TRÁNSITO";
        btnEjecutar.style.background = "#ff9800";
    } else if (opcion === 'egreso') {
        document.getElementById("form-egreso").style.display = "block";
        btnEjecutar.innerText = "ARCHIVAR EGRESO";
        btnEjecutar.style.background = "var(--accent-red)";
    } else if (opcion === 'limpiar') {
        document.getElementById("form-limpiar").style.display = "block";
        btnEjecutar.innerText = "EJECUTAR LIMPIEZA";
        btnEjecutar.style.background = "var(--accent-red)";
    }
};

document.getElementById("btn-ejecutar-gestion")?.addEventListener("click", async function () {
    const camaOrigen = document.getElementById("cama").value;
    const servicioOrigen = document.getElementById("servicio").value;
    const idOrigen = `${servicioOrigen.toLowerCase()}_${camaOrigen.toLowerCase()}`.replace(/\s+/g, '_');
    const paciente = document.getElementById("paciente").value.trim();
    const ficha = document.getElementById("ficha").value.trim();
    const rut = document.getElementById("rut").value.trim();

    if (window.accionGestionSeleccionada !== 'limpiar' && (!paciente || (!ficha && !rut))) {
        alert("⚠️ Ingrese al menos el Nombre y el N° de Ficha (o RUT) del paciente para realizar esta acción.");
        return;
    }

    // Llave maestra del documento en Tránsito y Archivo Histórico (Prioriza N° de Ficha)
    const idDocClinico = ficha ? `FICHA_${ficha.replace(/[^a-zA-Z0-9]/g, "")}` : window.generarHashClinico(rut);

    const btn = this;
    const textoOriginal = btn.innerText;
    btn.disabled = true;

    try {
        // ---------------------------------------------------------
        // 🧹 ACCIÓN: LIMPIAR PERFIL
        // ---------------------------------------------------------
        if (window.accionGestionSeleccionada === 'limpiar') {
            const tipoLimpieza = document.getElementById("gestion-tipo-limpieza").value;
            if (!confirm("⚠️ ¿Confirmar limpieza del perfil?")) { btn.disabled = false; return; }

            if (tipoLimpieza === "todo") {
                window.limpiarFormularioPerfil();
                await deleteDoc(doc(window.db, "camas_activas", idOrigen));
                alert("✅ Perfil vaciado completamente en la nube.");
            } else {
                // 1. Limpiar completamente las fechas de la cabecera y restaurar su estilo
                document.querySelectorAll(".header-fecha").forEach(inpFecha => {
                    inpFecha.value = "";
                    inpFecha.style.background = "transparent";
                    inpFecha.style.color = "var(--accent-blue)";
                });

                // 2. Si se habían agregado días adicionales (Día 11+), resetear a las 10 columnas base
                window.resetearColumnasDiaA10();

                // 3. Limpiar todas las celdas de la grilla de medicamentos
                document.querySelectorAll("#grillaFila tr input").forEach(inp => {
                    inp.value = "";
                    inp.classList.remove("alerta-sobredosis", "alerta-interaccion", "alerta-alergia");
                    inp.style.color = "";
                    delete inp.dataset.manual;
                    delete inp.dataset.pendiente;
                    delete inp.dataset.omitidoConciliacion;
                    window.syncCheckUI(inp);
                });

                // 4. Limpiar avisos y memoria CDSS/pendientes locales
                document.querySelectorAll("#grillaFila tr .mensaje-reaccion").forEach(msg => {
                    msg.style.display = "none";
                });
                window.medicamentosPendientes = {};
                window.sobredosisValidadas.clear();
                window.interaccionesValidadas.clear();
                window.alertasEmitidas.clear();

                // 5. Restablecer controles de despacho a valores iniciales
                const inpDias = document.getElementById("inputDias");
                if (inpDias) inpDias.value = "1";
                const selHoras = document.getElementById("selectHorasDespacho");
                if (selHoras) {
                    selHoras.value = "24";
                    selHoras.style.background = "rgba(64, 196, 255, 0.12)";
                    selHoras.style.color = "var(--accent-blue)";
                    selHoras.style.borderColor = "var(--accent-blue)";
                }

                // 6. Actualizar paneles laterales y sincronizar en Firestore
                window.actualizarSaldosYSidebar();
                window.forzarScrollGrillaArriba();
                await window.ejecutarGuardadoSilencioso(servicioOrigen, camaOrigen);
                alert("✅ Medicamentos y fechas limpiados correctamente.");
            }
            window.cerrarModalGestion();
        }

        // ---------------------------------------------------------
        // 🛏️ ACCIÓN: TRASLADO DE CAMA
        // ---------------------------------------------------------
        else if (window.accionGestionSeleccionada === 'traslado') {
            btn.innerText = "TRASLADANDO...";
            const servicioDestino = document.getElementById("gestion-nuevo-servicio").value;
            const camaDestino = document.getElementById("gestion-nueva-cama").value;

            if (!servicioDestino || !camaDestino) { alert("⚠️ Seleccione destino."); btn.disabled = false; btn.innerText = textoOriginal; return; }
            if (servicioDestino === servicioOrigen && camaDestino === camaOrigen) { alert("⚠️ El destino es igual al origen."); btn.disabled = false; btn.innerText = textoOriginal; return; }

            const idDestino = `${servicioDestino.toLowerCase()}_${camaDestino.toLowerCase()}`.replace(/\s+/g, '_');
            const refOrigen = doc(window.db, "camas_activas", idOrigen);
            const refDestino = doc(window.db, "camas_activas", idDestino);

            const snapOrigen = await getDoc(refOrigen);
            const snapDestino = await getDoc(refDestino);

            if (!snapOrigen.exists()) { alert("❌ Error: No hay datos en la cama origen."); btn.disabled = false; btn.innerText = textoOriginal; return; }

            let datosOrigen = snapOrigen.data();
            datosOrigen.servicio = servicioDestino;
            datosOrigen.cama = camaDestino;

            if (snapDestino.exists() && (snapDestino.data().nombre || snapDestino.data().ficha || snapDestino.data().rut_Vault || snapDestino.data().rut)) {
                // Hay paciente en la cama destino -> Colisión / Intercambio
                const datosOcupante = snapDestino.data();
                const confirmarCruce = confirm(`🚨 COLISIÓN DETECTADA:\nLa ${camaDestino} está ocupada por ${datosOcupante.nombre}.\n\n¿Deseas INTERCAMBIAR las camas de ambos pacientes?`);

                if (confirmarCruce) {
                    btn.innerText = "INTERCAMBIANDO...";
                    datosOcupante.servicio = servicioOrigen;
                    datosOcupante.cama = camaOrigen;

                    // Guardamos cruzado
                    await setDoc(refDestino, datosOrigen);
                    await setDoc(refOrigen, datosOcupante);

                    alert("✅ Intercambio exitoso. Los pacientes han cruzado sus camas.");
                    window.cerrarModalGestion();
                    window.cargarTratamientoPacienteCama();
                }
            } else {
                // Cama destino libre -> Movimiento directo
                await setDoc(refDestino, datosOrigen);
                await deleteDoc(refOrigen);

                alert(`✅ Traslado exitoso a ${servicioDestino} - ${camaDestino}`);
                window.cerrarModalGestion();
                window.cargarTratamientoPacienteCama();
            }
        }

        // ---------------------------------------------------------
        // 🚶 ACCIÓN: ENVIAR A TRÁNSITO (LLAVE MAESTRA: N° FICHA)
        // ---------------------------------------------------------
        else if (window.accionGestionSeleccionada === 'transito') {
            btn.innerText = "ENVIANDO A TRÁNSITO...";
            const refOrigen = doc(window.db, "camas_activas", idOrigen);
            const snapOrigen = await getDoc(refOrigen);

            if (snapOrigen.exists()) {
                let datosTransito = snapOrigen.data();
                datosTransito.idDocTransito = idDocClinico;
                datosTransito.origen = `${servicioOrigen} - ${camaOrigen}`;
                datosTransito.timestamp = new Date().getTime();
                delete datosTransito.rut; // Asegura que no viaje texto plano antiguo

                await setDoc(doc(window.db, "pacientes_transito", idDocClinico), JSON.parse(JSON.stringify(datosTransito)));
                await deleteDoc(refOrigen);

                alert("✅ Paciente enviado a Tránsito de forma segura.");
                window.cerrarModalGestion();
                window.limpiarFormularioPerfil();
                window.cargarSidebarTransito();
            }
        }

        // ---------------------------------------------------------
        // 🚪 ACCIÓN: EGRESO CLÍNICO (ARCHIVO CON LLAVE N° FICHA)
        // ---------------------------------------------------------
        else if (window.accionGestionSeleccionada === 'egreso') {
            btn.innerText = "ARCHIVANDO EGRESO...";
            // 1. Cortar de inmediato cualquier autoguardado pendiente para que no resucite la cama
            clearTimeout(window.temporizadorGuardado);
            window.isCargandoPerfil = true;

            const motivo = document.getElementById("gestion-motivo-egreso").value;
            // Asegurar que los últimos cambios en pantalla (ej. Días: 30) estén guardados antes de mover al archivo
            const refOrigen = doc(window.db, "camas_activas", idOrigen);
            let snapOrigen = await getDoc(refOrigen);

            let datosEgreso = snapOrigen.exists() ? snapOrigen.data() : {
                cama: camaOrigen,
                servicio: servicioOrigen,
                ficha: ficha,
                idFichaMaestra: window.obtenerLlaveMaestraPaciente(),
                rut_Vault: window.cifrarDatoSensible(rut),
                rut_Hash: window.generarHashClinico(rut),
                nombre: paciente,
                peso: document.getElementById("peso").value.trim(),
                genero: document.getElementById("genero")?.value || "",
                fechaIngreso: document.getElementById("fechaIngreso").value,
                diagnostico: document.getElementById("diagnostico").value.trim(),
                alergia: document.getElementById("alergiaPaciente")?.value.trim() || "",
                fechasCabecera: Array.from(document.querySelectorAll(".header-fecha")).map(i => i.value),
                medicamentos: []
            };

            datosEgreso.idDocHistorico = idDocClinico;
            datosEgreso.motivoEgreso = motivo;
            delete datosEgreso.rut;
            const hoy = new Date();
            datosEgreso.fechaEgreso = `${hoy.getDate().toString().padStart(2, '0')}/${(hoy.getMonth() + 1).toString().padStart(2, '0')}/${hoy.getFullYear()}`;
            datosEgreso.ultimaModificacion = hoy.toISOString();

            // 2. Archivar en histórico y eliminar de camas activas
            await setDoc(doc(window.db, "archivo_historico", idDocClinico), JSON.parse(JSON.stringify(datosEgreso)));
            await deleteDoc(refOrigen);

            // 3. Limpiar también caché local de saldos y pendientes de esta cama
            let llaveLocal = window.obtenerLlaveMaestraPaciente();
            localStorage.removeItem("saldos_" + llaveLocal);
            localStorage.removeItem("pendientes_" + llaveLocal);
            localStorage.removeItem("pendientes_" + idOrigen);

            window.cerrarModalGestion();

            setTimeout(() => {
                const deseaImprimir = confirm(`✅ Egreso archivado en la nube (${motivo}). Cama liberada.\n\n¿Desea generar el Comprobante de Alta para respaldar el retiro de medicamentos?`);
                if (deseaImprimir) {
                    document.body.classList.add("impresion-alta");
                    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
                    if (usuario && usuario.nombre) {
                        const firmaEl = document.getElementById("firma-farmacia-nombre");
                        if (firmaEl) firmaEl.innerText = usuario.nombre;
                    }
                    if (typeof window.imprimirSeguro === "function") window.imprimirSeguro();
                    // Limpiar la pantalla automáticamente apenas se cierra el diálogo de impresión
                    setTimeout(() => {
                        document.body.classList.remove("impresion-alta");
                        window.limpiarFormularioPerfil();
                        window.isCargandoPerfil = false;
                    }, 500);
                } else {
                    window.limpiarFormularioPerfil();
                    window.isCargandoPerfil = false;
                }
            }, 350);
        }

    } catch (error) {
        console.error("Error en gestión:", error);
        alert("❌ Error de red al gestionar paciente: " + error.message);
    } finally {
        btn.disabled = false;
        btn.innerText = textoOriginal;
    }
});

// ============================================================================
// 🏥 FUNCIONES DEL PANEL DE TRÁNSITO
// ============================================================================

window.cargarSidebarTransito = async function () {
    const contenedor = document.getElementById("sidebar-transito-content");
    const badge = document.getElementById("badge-transito");

    try {
        const querySnapshot = await getDocs(collection(window.db, "pacientes_transito"));
        let pacientes = [];
        querySnapshot.forEach((docSnap) => {
            const d = docSnap.data();
            d.idDocTransito = docSnap.id;
            pacientes.push(d);
        });

        if (pacientes.length === 0) {
            if (badge) badge.style.display = "none";
            if (contenedor) contenedor.innerHTML = `
                <div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 13px; line-height: 1.5;">
                    <span class="material-icons-round" style="font-size: 32px; color: var(--glass-border); margin-bottom: 10px;">transfer_within_a_station</span><br>
                    No hay pacientes en tránsito. Las camas liberadas aparecerán aquí.
                </div>`;
            return;
        }

        if (badge) {
            badge.style.display = "inline-block";
            badge.innerText = pacientes.length;
        }

        pacientes.sort((a, b) => b.timestamp - a.timestamp);

        let html = "";
        pacientes.forEach(p => {
            let ahora = new Date().getTime();
            let diffMinutos = Math.floor((ahora - (p.timestamp || ahora)) / 60000);
            let tiempoStr = diffMinutos < 60 ? `Hace ${diffMinutos} min` : `Hace ${Math.floor(diffMinutos / 60)} hrs`;

            html += `
            <div class="nutricion-item" style="border-left: 4px solid var(--accent-red); display: block; background: rgba(255, 82, 82, 0.05);">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span class="nutricion-info" style="text-transform: uppercase;">${p.nombre}</span>
                    <span class="badge" style="background: var(--accent-red); color: white; font-size: 9px; padding: 3px 6px; border-radius: 4px;">EN ESPERA</span>
                </div>
                <div style="margin-top: 10px; display: flex; justify-content: space-between; align-items: flex-end;">
                    <div>
                        <span class="nutricion-vol" style="color: var(--text-muted); display: flex; align-items: center; gap: 4px;">
                            <span class="material-icons-round" style="font-size: 12px;">bed</span> De: ${p.origen}
                        </span>
                        <span class="nutricion-vol" style="color: var(--accent-blue); font-weight: bold; margin-top: 4px; display: flex; align-items: center; gap: 4px; font-size: 11px;">
                            <span class="material-icons-round" style="font-size: 12px;">schedule</span> ${tiempoStr}
                        </span>
                    </div>
                    <div style="display: flex; gap: 5px;">
                        <button onclick="window.ejecutarAltaTransito('${p.idDocTransito}', '${p.nombre}')" style="background: var(--accent-red); color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 10px; font-weight: bold; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.2);" title="Dar de Alta Definitiva">ALTA</button>
                        <button onclick="window.ejecutarRescate('${p.idDocTransito}', '${p.nombre}')" style="background: var(--accent-blue); color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 10px; font-weight: bold; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.2);">RESCATAR</button>
                    </div>
                </div>
            </div>`;
        });
        if (contenedor) contenedor.innerHTML = html;

    } catch (e) {
        console.error("Error cargando tránsito:", e);
    }
};

window.ejecutarRescate = async function (rutPaciente, nombrePaciente) {
    const servicioDestino = document.getElementById("servicio").value;
    const camaDestino = document.getElementById("cama").value;

    if (!servicioDestino || !camaDestino) {
        alert("⚠️ Seleccione el Servicio y la Cama en la pantalla principal donde desea ingresar al paciente.");
        return;
    }

    const confirmar = confirm(`¿Desea asignar a ${nombrePaciente} a la ${camaDestino} de ${servicioDestino}?`);
    if (!confirmar) return;

    try {
        const idDestino = `${servicioDestino.toLowerCase()}_${camaDestino.toLowerCase()}`.replace(/\s+/g, '_');
        const refDestino = doc(window.db, "camas_activas", idDestino);
        const snapDestino = await getDoc(refDestino);

        if (snapDestino.exists() && (snapDestino.data().nombre || snapDestino.data().ficha || snapDestino.data().rut_Vault || snapDestino.data().rut)) {
            alert(`🚨 La ${camaDestino} está ocupada por ${snapDestino.data().nombre}. Mueva el selector a una cama vacía primero.`);
            return;
        }

        const refTransito = doc(window.db, "pacientes_transito", rutPaciente);
        const snapTransito = await getDoc(refTransito);

        if (snapTransito.exists()) {
            let datos = snapTransito.data();
            datos.servicio = servicioDestino;
            datos.cama = camaDestino;

            await setDoc(refDestino, datos);
            await deleteDoc(refTransito);

            alert(`✅ ${nombrePaciente} ha sido rescatado y asignado a la ${camaDestino}.`);
            window.cargarSidebarTransito();
            window.cargarTratamientoPacienteCama();
        }
    } catch (e) {
        alert("❌ Error de conexión: " + e.message);
    }
};

window.ejecutarAltaTransito = function (rutPaciente, nombrePaciente) {
    let modalHtml = document.getElementById("modal-alta-transito-rapida");
    if (!modalHtml) {
        modalHtml = document.createElement("div");
        modalHtml.id = "modal-alta-transito-rapida";
        modalHtml.className = "modal-overlay";
        modalHtml.style.zIndex = "9999999";
        modalHtml.innerHTML = `
            <div class="modal-container" style="width: 500px;">
                <div class="modal-header">
                    <span class="material-icons-round icon" style="color: var(--accent-red); font-size: 48px;">output</span>
                    <div>
                        <div style="font-size: 20px; font-weight: 800; color: var(--text-main); text-transform: uppercase;">EGRESO DESDE TRÁNSITO</div>
                        <div style="color: var(--text-muted); font-size: 13px; margin-top: 5px;">Paciente: <b id="nombre-alta-transito" style="color: var(--accent-blue);"></b></div>
                    </div>
                </div>
                <div class="gestion-formulario" style="display: block; padding: 20px; margin-top: 20px;">
                    <label style="font-size: 12px; font-weight: 800; color: var(--accent-red); text-transform: uppercase;">Motivo de Cierre de Perfil:</label>
                    <select id="motivo-alta-transito" class="login-input" style="width: 100%; margin-top: 10px; margin-bottom: 0;">
                        <option value="Alta Médica">Alta Médica</option>
                        <option value="Traslado a otro Hospital">Traslado a otro Hospital</option>
                        <option value="Fallecimiento">Fallecimiento</option>
                        <option value="Error de Registro">Error de Registro (Anular)</option>
                    </select>
                </div>
                <div class="modal-actions" style="margin-top: 20px;">
                    <button class="btn-entendido" onclick="document.getElementById('modal-alta-transito-rapida').classList.remove('show'); setTimeout(() => document.getElementById('modal-alta-transito-rapida').style.display = 'none', 300);">CANCELAR</button>
                    <button class="btn-validar" id="btn-confirmar-alta-transito" style="background: var(--accent-red);">ARCHIVAR EGRESO</button>
                </div>
            </div>
        `;
        document.body.appendChild(modalHtml);
    }

    document.getElementById("nombre-alta-transito").innerText = nombrePaciente;
    modalHtml.style.display = "flex";
    setTimeout(() => modalHtml.classList.add("show"), 10);

    const btnConfirmar = document.getElementById("btn-confirmar-alta-transito");
    const newBtnConfirmar = btnConfirmar.cloneNode(true);
    btnConfirmar.parentNode.replaceChild(newBtnConfirmar, btnConfirmar);

    newBtnConfirmar.onclick = async function () {
        const motivoFinal = document.getElementById("motivo-alta-transito").value;
        const textOriginal = this.innerText;
        this.innerText = "ARCHIVANDO...";
        this.disabled = true;

        try {
            const refTransito = doc(window.db, "pacientes_transito", rutPaciente);
            const snapTransito = await getDoc(refTransito);

            if (snapTransito.exists()) {
                let datosEgreso = snapTransito.data();
                datosEgreso.motivoEgreso = motivoFinal;
                const hoy = new Date();
                datosEgreso.fechaEgreso = `${hoy.getDate().toString().padStart(2, '0')}/${(hoy.getMonth() + 1).toString().padStart(2, '0')}/${hoy.getFullYear()}`;

                await setDoc(doc(window.db, "archivo_historico", rutPaciente), datosEgreso);
                await deleteDoc(refTransito);

                modalHtml.classList.remove('show');
                setTimeout(() => modalHtml.style.display = 'none', 300);
                alert(`✅ ${nombrePaciente} ha sido archivado/dado de alta correctamente.`);
                window.cargarSidebarTransito();
            }
        } catch (err) {
            alert("❌ Error de conexión: " + err.message);
        } finally {
            this.innerText = textOriginal;
            this.disabled = false;
        }
    };
};

document.getElementById("tab-transito")?.addEventListener("click", window.cargarSidebarTransito);

// ============================================================================
// 13. ARRANQUE INICIAL DEL SISTEMA
// ============================================================================
if (localStorage.getItem("themePreference") === "light") {
    document.body.classList.add("light-theme");
    const icon = document.getElementById("theme-icon");
    if (icon) icon.textContent = "dark_mode";
}

setTimeout(async () => {
    await window.cargarListasMaestras();
    await window.cargarDashboardBienvenida();

    const sesionActiva = sessionStorage.getItem("FarmaPerfil_Sesion");
    if (sesionActiva) {
        const usuario = JSON.parse(sesionActiva);
        document.getElementById("loginStepCredentials").style.display = "none";
        document.getElementById("welcomeUserName").innerText = `¡HOLA, ${usuario.nombre}!`;
        document.getElementById("loginStepService").style.display = "block";
    }
}, 100);

// ============================================================================
// 14. MÓDULO INTEGRADO DE BODEGA Y DESPACHO (DISEÑO ORIGINAL RESTAURADO)
// ============================================================================

const SERVICIOS_DESPACHO = [
    'UCI Norte', 'UCI Sur A', 'UCI Sur B', 'UTI',
    'MEDICINA', 'UCM', 'CIRUGIA', 'PEDIATRIA'
];

const NUTRI_DB = [
    "Diben HP 1.5 kcal 500 mL", "Diben 1.0 kcal 1000 mL", "Fresubin 2 kcal HP 500 mL",
    "Fresubin HP Energy 1.5 kcal 1000 mL", "Fresubin Intensive 500 mL",
    "Fresubin Original 500 mL", "Jevity 1000 mL", "SmofKabiven Central 2200 kcal",
    "SmofKabiven Extra Nitrogeno 1800 kcal", "SmofKabiven Periferica 1300 kcal", "Survimed OPD HN 500 mL",
    "Osmolite 1000 mL"
];

const SOLU_DB = [
    "Agua Estéril 10 mL", "Glucosa 5% 250 mL", "Glucosa 5% 500 mL", "Glucosa 5% 1000 mL",
    "Glucosa 10 % 250 mL", "Glucosa 10 % 500 mL", "Glucosa 10 % 1000 mL",
    "Glucosa 30 % 20 mL", "Glucosa 30 % 500 mL", "Glucosalino 500 mL", "Glucosalino 1000 mL",
    "Ringer Lactato 500 mL", "Sodio Cloruro 09% 5 mL", "Sodio Cloruro 09% 20 mL", "Sodio Cloruro 0.9% 100 mL",
    "Sodio Cloruro 0.9% 250 mL", "Sodio Cloruro 0.9% 500 mL", "Sodio Cloruro 0.9% 1000 mL", "Potasio Cloruro 2 g (10% en 10 mL)",
    "Sodio Cloruro 10% 20 mL", "Sodio Bicarbonato 2/3 Molar 250 mL"
];

const STOCK_DB = [
    "Lactulosa 66.7% 200 mL", "Potasio Gluconato 31.2% 200 mL", "Salbutamol 5 mg/mL", "Ipratropio Bromuro DE 0.025%",
    "Insulina NPH 100 UI/10 mL", "Insulina Cristalina 100 UI/10 mL"
];

window.initDespachoData = function () {
    let obj = {};
    SERVICIOS_DESPACHO.forEach(s => {
        obj[s] = {};
        [...NUTRI_DB, ...SOLU_DB, ...STOCK_DB].forEach(p => obj[s][p] = 0);
    });
    return obj;
};

// Usamos la misma llave 'nutri_stock_v6' para rescatar datos previos si existían
window.despachoData = JSON.parse(localStorage.getItem('nutri_stock_v6')) || window.initDespachoData();
// Asegurar que todos los servicios de la lista existan en el objeto cargado
SERVICIOS_DESPACHO.forEach(s => {
    if (!window.despachoData[s]) {
        window.despachoData[s] = {};
        [...NUTRI_DB, ...SOLU_DB, ...STOCK_DB].forEach(p => window.despachoData[s][p] = 0);
    }
});

window.despachoSrv = SERVICIOS_DESPACHO[0];
window.despachoCat = "nutri";
window.numpadItem = "";

window.saveDespacho = function () {
    localStorage.setItem('nutri_stock_v6', JSON.stringify(window.despachoData));
};

window.abrirDespachoModal = function () {
    let overlay = document.getElementById('modalDespachoOverlay');

    // Reconstruimos el contenedor con el diseño exacto del módulo original
    if (overlay) overlay.remove();

    overlay = document.createElement("div");
    overlay.id = "modalDespachoOverlay";
    overlay.className = "modal-overlay";
    overlay.style.cssText = "z-index: 999999; background: rgba(0,0,0,0.6); backdrop-filter: blur(4px);";

    overlay.innerHTML = `
      <style>
        #modalDespachoBox {
          width: 95%; max-width: 1000px; height: 90vh;
          background: var(--bg-gradient);
          border-radius: 24px; position: relative; overflow-y: auto; overflow-x: hidden;
          box-shadow: 0 25px 50px rgba(0,0,0,0.5);
          border: 1px solid var(--glass-border);
          display: flex; flex-direction: column;
          scrollbar-width: none; user-select: none;
        }
        #modalDespachoBox::-webkit-scrollbar { display: none !important; }
        
        #modalDespachoBox .desp-top-bar {
          position: sticky; top: 0; z-index: 1000;
          padding: 15px 75px 15px 20px;
          border-bottom: 1px solid var(--glass-border);
          border-radius: 0 0 16px 16px;
          background: var(--panel-bg);
          backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
          margin-bottom: 20px;
        }
        #modalDespachoBox .desp-header {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 15px; flex-wrap: wrap; gap: 15px;
        }
        #modalDespachoBox .desp-title {
          display: flex; align-items: center; gap: 10px; color: var(--accent-green);
          padding: 5px; border-radius: 8px;
        }
        #modalDespachoBox .desp-title h2 {
          margin: 0; font-size: 20px; font-weight: 900; letter-spacing: 1px;
          color: var(--accent-green); text-transform: uppercase;
        }
        #modalDespachoBox .desp-close-btn {
          position: absolute; top: 15px; right: 15px; z-index: 10000;
          background: rgba(0,0,0,0.6); color: white; border: none;
          border-radius: 50%; width: 36px; height: 36px; cursor: pointer;
          display: flex; justify-content: center; align-items: center;
          backdrop-filter: blur(10px); transition: 0.2s;
        }
        #modalDespachoBox .desp-close-btn:hover { transform: scale(1.08); background: rgba(255,82,82,0.8); }

        #modalDespachoBox .desp-tabs {
          display: flex; justify-content: space-around;
          font-size: 11px; font-weight: bold; gap: 10px; flex-wrap: wrap; margin-top: 0;
        }
        #modalDespachoBox .desp-tab {
          flex: 1; text-align: center; cursor: pointer; padding: 10px 5px; min-width: 100px;
          border-radius: 12px; border: 1px solid transparent; background: transparent;
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          font-family: inherit; font-weight: bold; letter-spacing: 0.5px; color: var(--text-muted);
        }
        #modalDespachoBox .desp-tab:hover {
          border-color: var(--accent-blue); background: rgba(64, 196, 255, 0.1);
          transform: translateY(-4px); box-shadow: 0 8px 15px rgba(0,0,0,0.2); color: var(--text-main);
        }
        #modalDespachoBox .desp-tab.active {
          color: var(--accent-blue); border-color: var(--accent-blue);
          background: rgba(64, 196, 255, 0.2); transform: translateY(-4px);
          box-shadow: 0 8px 15px rgba(0,0,0,0.3);
        }
        #modalDespachoBox .desp-tab.total.active {
          color: var(--accent-green); border-color: var(--accent-green); background: rgba(0, 230, 118, 0.2);
        }
        #modalDespachoBox .desp-tab.total:hover {
          border-color: var(--accent-green); background: rgba(0, 230, 118, 0.1); color: var(--text-main);
        }

        #modalDespachoBox .desp-main { padding: 0 20px 20px 20px; flex: 1; }
        #modalDespachoBox .desp-items-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 15px;
        }
        /* TARJETA HORIZONTAL IDÉNTICA A LA IMAGEN 2 */
        #modalDespachoBox .desp-card {
          padding: 15px; display: flex; flex-direction: row; justify-content: space-between; align-items: center;
          background: var(--glass-bg); backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
          border: 1px solid var(--glass-border); border-radius: 16px;
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.1);
          animation: popDesp 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275) both; transition: all 0.3s ease;
        }
        #modalDespachoBox .desp-card:hover {
          transform: translateY(-3px); border-color: var(--accent-blue); box-shadow: 0 8px 20px rgba(0,0,0,0.25);
        }
        @keyframes popDesp {
          0% { transform: scale(0.95) translateY(10px); opacity: 0; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
      </style>

      <div id="modalDespachoBox">
        <button class="desp-close-btn" onclick="window.cerrarDespachoModal()" title="Cerrar">
          <span class="material-icons-round">close</span>
        </button>

        <div class="desp-top-bar">
          <div class="desp-header">
            <div class="desp-title">
              <span class="material-icons-round" style="font-size: 24px; color: var(--accent-blue);">local_shipping</span>
              <h2>Módulo de Despacho</h2>
            </div>
            
            <div class="input-pill">
              <span class="material-icons-round" style="font-size: 18px; color: var(--text-muted);">domain</span>
              <select id="despachoSrvSelect" onchange="window.despachoSetSrv(this.value)">
                <option value="UCI Norte">UCI Norte</option>
                <option value="UCI Sur A">UCI Sur A</option>
                <option value="UCI Sur B">UCI Sur B</option>
                <option value="UTI">UTI</option>
                <option value="MEDICINA">MEDICINA</option>
                <option value="UCM">UCM</option>
                <option value="CIRUGIA">CIRUGÍA</option>
                <option value="PEDIATRIA">PEDIATRÍA</option>
              </select>
            </div>
          </div>

          <div class="desp-tabs">
            <button class="desp-tab active" id="btn-nutri" onclick="window.despachoSetCat('nutri')">
              <span class="material-icons-round" style="font-size: 18px;">local_dining</span>
              NUTRICIONES
            </button>
            <button class="desp-tab" id="btn-solu" onclick="window.despachoSetCat('solu')">
              <span class="material-icons-round" style="font-size: 18px;">water_drop</span>
              SOLUCIONES
            </button>
            <button class="desp-tab" id="btn-stock" onclick="window.despachoSetCat('stock')">
              <span class="material-icons-round" style="font-size: 18px;">medication</span>
              STOCK CLÍNICO
            </button>
            <button class="desp-tab total" id="btn-total" onclick="window.despachoSetCat('total')">
              <span class="material-icons-round" style="font-size: 18px;">summarize</span>
              HOJA DE RUTA
            </button>
          </div>
        </div>

        <div class="desp-main">
          <div id="despachoContent" class="desp-items-grid"></div>
          <div id="despachoFooterActions" class="footer-actions"></div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    // Crear teclado numérico flotante si no existe
    if (!document.getElementById('numpad-overlay')) {
        const numpad = document.createElement("div");
        numpad.id = "numpad-overlay";
        numpad.className = "numpad-overlay";
        numpad.style.zIndex = "9999999";
        numpad.innerHTML = `
          <div class="numpad-box">
            <div class="numpad-header">
              <div class="numpad-title" id="numpad-title">Nombre del Producto</div>
              <button onclick="window.closeNumpad()" class="btn-c" style="background: rgba(255, 82, 82, 0.15); color: var(--accent-red); width: 35px; height: 35px; border:none;">X</button>
            </div>
            <div class="numpad-display" id="numpad-val">0</div>
            <div class="keypad-grid">
              <button class="key-btn" onclick="window.numpadType('1')">1</button>
              <button class="key-btn" onclick="window.numpadType('2')">2</button>
              <button class="key-btn" onclick="window.numpadType('3')">3</button>
              <button class="key-btn" onclick="window.numpadType('4')">4</button>
              <button class="key-btn" onclick="window.numpadType('5')">5</button>
              <button class="key-btn" onclick="window.numpadType('6')">6</button>
              <button class="key-btn" onclick="window.numpadType('7')">7</button>
              <button class="key-btn" onclick="window.numpadType('8')">8</button>
              <button class="key-btn" onclick="window.numpadType('9')">9</button>
              <button class="key-btn del-key" onclick="window.numpadType('C')">C</button>
              <button class="key-btn" onclick="window.numpadType('0')">0</button>
              <button class="key-btn action-key" onclick="window.numpadType('DEL')">⌫</button>
              <button class="key-next" onclick="window.numpadConfirm()">CONFIRMAR</button>
            </div>
          </div>
        `;
        document.body.appendChild(numpad);
    }

    document.getElementById("despachoSrvSelect").value = window.despachoSrv;

    overlay.style.display = 'flex';
    setTimeout(() => { overlay.classList.add('show'); overlay.style.opacity = '1'; }, 10);
    window.despachoSetCat(window.despachoCat || 'nutri');
};

window.cerrarDespachoModal = function () {
    const overlay = document.getElementById('modalDespachoOverlay');
    if (!overlay) return;
    overlay.classList.remove('show');
    overlay.style.opacity = '0';
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
};

window.despachoSetSrv = function (s) {
    window.despachoSrv = s;
    window.renderDespachoList();
};

window.despachoSetCat = function (c) {
    window.despachoCat = c;
    document.querySelectorAll('#modalDespachoBox .desp-tab').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById('btn-' + c);
    if (btn) btn.classList.add('active');
    window.renderDespachoList();
};

window.getSafeId = function (str) { return str.replace(/[^a-zA-Z0-9]/g, '_'); };

window.renderDespachoList = function () {
    const c = document.getElementById('despachoContent');
    const f = document.getElementById('despachoFooterActions');
    if (!c || !f) return;
    c.innerHTML = ''; f.innerHTML = '';

    if (window.despachoCat === 'total') {
        c.className = "summary-grid";
        window.renderTotalBodega(c, f);
    } else {
        c.className = "desp-items-grid";
        let listado = window.despachoCat === 'nutri' ? NUTRI_DB : (window.despachoCat === 'solu' ? SOLU_DB : STOCK_DB);

        listado.forEach((p, index) => {
            const val = (window.despachoData[window.despachoSrv] && window.despachoData[window.despachoSrv][p]) || 0;
            const div = document.createElement('div');
            div.className = 'desp-card';
            div.style.animationDelay = (index * 0.02) + "s";

            let namePart = p; let volPart = "";
            const parts = p.split(' ');
            if (parts.length > 1) {
                volPart = parts.slice(-2).join(' ');
                namePart = parts.slice(0, -2).join(' ');
            }

            div.innerHTML = `
              <div class="item-info">
                <div class="item-name">${namePart}</div>
                <div class="item-vol">${volPart}</div>
              </div>
              <div class="counter">
                <button class="btn-c" onclick="window.updDespacho('${p}', -1)">−</button>
                <input type="text" readonly class="val-i" id="input-${window.getSafeId(p)}" value="${val}" onclick="window.openNumpad('${p}')">
                <button class="btn-c" onclick="window.updDespacho('${p}', 1)">+</button>
              </div>
            `;
            c.appendChild(div);
        });

        f.innerHTML = `
            <button class="btn-action btn-reset" onclick="window.resetDespacho()">
              <span class="material-icons-round">delete_sweep</span> Borrar Día
            </button>
            <button class="btn-action" onclick="window.descargarInforme()">
              <span class="material-icons-round">picture_as_pdf</span> Imprimir Ruta
            </button>
        `;
    }
};

window.renderTotalBodega = function (c, f) {
    let hayAlgo = false;

    [...NUTRI_DB, ...SOLU_DB, ...STOCK_DB].forEach((p, index) => {
        let totalP = 0; let rows = '';
        SERVICIOS_DESPACHO.forEach(s => {
            let v = (window.despachoData[s] && window.despachoData[s][p]) || 0;
            if (v > 0) { totalP += v; rows += `<div>${s}: <span class="service-val">${v}</span></div>`; }
        });

        if (totalP > 0) {
            hayAlgo = true;
            const div = document.createElement('div');
            div.className = 'summary-group';
            div.style.animationDelay = (index * 0.03) + "s";
            div.innerHTML = `
              <div class="summary-header">
                <div class="item-name" style="max-width:75%; font-size:15px; margin:0;">${p}</div>
                <div class="summary-grand-total">${totalP}</div>
              </div>
              <div class="service-breakdown">${rows}</div>
            `;
            c.appendChild(div);
        }
    });

    if (!hayAlgo) {
        c.innerHTML = `
          <div class="empty-state">
            <span class="material-icons-round" style="font-size: 60px; margin-bottom:15px; opacity:0.3;">inventory_2</span><br>
            Bodega vacía. No hay despachos registrados para hoy.
          </div>`;
    } else {
        f.innerHTML = `
          <button class="btn-action" style="flex: 1;" onclick="window.descargarInforme()">
            <span class="material-icons-round">print</span> Imprimir Hoja de Ruta Completa
          </button>
        `;
    }
};

window.updDespacho = function (p, delta) {
    let v = ((window.despachoData[window.despachoSrv] && window.despachoData[window.despachoSrv][p]) || 0) + delta;
    v = v < 0 ? 0 : v;
    window.despachoData[window.despachoSrv][p] = v;
    window.saveDespacho();
    let inputEl = document.getElementById('input-' + window.getSafeId(p));
    if (inputEl) inputEl.value = v;
};

// TECLADO VIRTUAL DESPACHO
window.openNumpad = function (item) {
    window.numpadItem = item;
    let val = (window.despachoData[window.despachoSrv] && window.despachoData[window.despachoSrv][item]) || 0;
    document.getElementById('numpad-title').innerText = item;
    document.getElementById('numpad-val').innerText = val;
    document.getElementById('numpad-overlay').classList.add('active');
};

window.closeNumpad = function () {
    document.getElementById('numpad-overlay').classList.remove('active');
};

window.numpadType = function (key) {
    let display = document.getElementById('numpad-val');
    let val = display.innerText;
    if (key === 'C') display.innerText = '0';
    else if (key === 'DEL') display.innerText = val.length > 1 ? val.slice(0, -1) : '0';
    else display.innerText = val === '0' ? key : val + key;
    if (display.innerText === '') display.innerText = '0';
};

window.numpadConfirm = function () {
    let num = parseInt(document.getElementById('numpad-val').innerText);
    window.despachoData[window.despachoSrv][window.numpadItem] = (isNaN(num) || num < 0) ? 0 : num;
    window.saveDespacho();
    let inputEl = document.getElementById('input-' + window.getSafeId(window.numpadItem));
    if (inputEl) inputEl.value = window.despachoData[window.despachoSrv][window.numpadItem];
    window.closeNumpad();
};

document.addEventListener('keydown', function (event) {
    const overlay = document.getElementById('numpad-overlay');
    if (!overlay || !overlay.classList.contains('active')) return;

    const key = event.key;
    if (/^[0-9]$/.test(key)) { event.preventDefault(); window.numpadType(key); }
    else if (key === 'Backspace') { event.preventDefault(); window.numpadType('DEL'); }
    else if (key === 'Escape') { event.preventDefault(); window.closeNumpad(); }
    else if (key === 'Enter') { event.preventDefault(); window.numpadConfirm(); }
    else if (key.toUpperCase() === 'C') { event.preventDefault(); window.numpadType('C'); }
});

// ACCIONES GENERALES DESPACHO
window.resetDespacho = function () {
    Swal.fire({
        title: '¿Reiniciar Sistema?',
        text: 'Se borrarán todos los conteos de TODOS los servicios clínicos.',
        icon: 'warning',
        showCancelButton: true, confirmButtonColor: '#ff5252', cancelButtonColor: '#3c3c43',
        confirmButtonText: 'Sí, limpiar todo', cancelButtonText: 'Cancelar',
        background: document.body.classList.contains('light-theme') ? '#ffffff' : '#1c1c1e',
        color: document.body.classList.contains('light-theme') ? '#000000' : '#ffffff',
        borderRadius: '20px',
        didOpen: () => {
            const swalContainer = document.querySelector('.swal2-container');
            if (swalContainer) swalContainer.style.zIndex = '99999999';
        }
    }).then(r => {
        if (r.isConfirmed) {
            window.despachoData = window.initDespachoData();
            window.saveDespacho();
            window.despachoSetCat('nutri');
        }
    });
};

window.descargarInforme = function () {
    let fecha = new Date().toLocaleDateString('es-CL');
    let hora = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });

    let html = `<html><head><title>Despacho Farmacia - ${fecha}</title><style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap');
      body { font-family: 'Inter', sans-serif; padding: 20px; color: #1c1c1e; max-width: 100%; margin: 0 auto; }
      .header { text-align: center; border-bottom: 2px solid #1c1c1e; padding-bottom: 8px; margin-bottom: 15px; }
      .header h1 { margin: 0; font-size: 20px; font-weight: 900; text-transform: uppercase; color: #1c1c1e; }
      .header p { margin: 4px 0 0 0; color: #666; font-size: 11px; font-weight: 600; }
      .service-block { page-break-inside: avoid; margin-bottom: 20px; border: 2px solid #e5e5ea; border-radius: 10px; overflow: hidden; }
      .service-title { background: #1c1c1e; color: #fff; padding: 8px 15px; font-weight: 900; font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px; }
      .category-title { background: #f2f2f7; font-weight: 800; font-size: 11px; color: #444; padding: 4px 15px; border-bottom: 1px solid #e5e5ea; border-top: 1px solid #e5e5ea; text-transform: uppercase; }
      .category-title:first-child { border-top: none; }
      .items-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 10px 15px; }
      .item-row { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #d1d1d6; padding-bottom: 4px; }
      .item-name { font-weight: 700; font-size: 12px; color: #1c1c1e; line-height: 1.2; padding-right: 10px; }
      .item-total { font-size: 15px; font-weight: 900; color: #1c1c1e; min-width: 25px; text-align: right; }
      @media print { 
        @page { margin: 10mm; size: A4 portrait; }
        body { padding: 0; } html { zoom: 0.95; }
        .service-block { border: 1px solid #000; }
        .service-title { background: #000 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .category-title { background: #eee !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    </style></head><body>
      <div class="header"><h1>Hoja de Ruta - Despacho por Servicio</h1><p>Generado el ${fecha} a las ${hora} - Hospital El Pino</p></div>`;

    let hayDatosGlobal = false;

    SERVICIOS_DESPACHO.forEach(srv => {
        let srvHasData = false;
        let srvHTML = `<div class="service-block"><div class="service-title">${srv}</div>`;

        let nutriHTML = ''; NUTRI_DB.forEach(p => { let v = window.despachoData[srv][p] || 0; if (v > 0) nutriHTML += `<div class="item-row"><div class="item-name">${p}</div><div class="item-total">${v}</div></div>`; });
        if (nutriHTML) { srvHasData = true; srvHTML += `<div class="category-title">Nutriciones</div><div class="items-grid">${nutriHTML}</div>`; }

        let soluHTML = ''; SOLU_DB.forEach(p => { let v = window.despachoData[srv][p] || 0; if (v > 0) soluHTML += `<div class="item-row"><div class="item-name">${p}</div><div class="item-total">${v}</div></div>`; });
        if (soluHTML) { srvHasData = true; srvHTML += `<div class="category-title">Soluciones</div><div class="items-grid">${soluHTML}</div>`; }

        let stockHTML = ''; STOCK_DB.forEach(p => { let v = window.despachoData[srv][p] || 0; if (v > 0) stockHTML += `<div class="item-row"><div class="item-name">${p}</div><div class="item-total">${v}</div></div>`; });
        if (stockHTML) { srvHasData = true; srvHTML += `<div class="category-title">Stock Clínico</div><div class="items-grid">${stockHTML}</div>`; }

        srvHTML += `</div>`;
        if (srvHasData) { hayDatosGlobal = true; html += srvHTML; }
    });

    if (!hayDatosGlobal) { html += `<div style="text-align:center; padding: 50px; color: #888; font-weight:600;">No hay productos registrados para despachar.</div>`; }
    html += `</body></html>`;

    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    setTimeout(() => { win.print(); }, 300);
};

// ============================================================================
// 15. MÓDULO INTEGRADO: CALCULADORA CLÍNICA (AUTO-INYECTABLE Y SINCRONIZADA)
// ============================================================================

const CALC_DB_MEDS = {
    "Salbutamol 100 mcg": 200,
    "Bromuro Ipratropio 20 mcg": 200,
    "Budesonida 200 mcg": 120,
    "Fluticasona 125 mcg": 120,
    "Salmeterol / Fluticasona 25/125 mcg": 120,
    "Salmeterol / Fluticasona 25/250 mcg": 120,
    "Tiotropio / Olodaterol 2.5/2.5 mcg": 30,
    "Budesonida / Formoterol 160/4.5 mcg": 60,
    "Budesonida / Formoterol 320/9 mcg": 120
};

const CALC_DB_LIQUIDOS = {
    "Amoxicilina 250 mg/5 mL": { mg: 250, ml: 5, total: 60 },
    "Amoxicilina 500 mg/5 mL": { mg: 500, ml: 5, total: 60 },
    "Ácido Ursodesoxicólico 250 mg/5 mL": { mg: 250, ml: 5, total: 200 },
    "Ácido Valproico 250 mg/5 mL": { mg: 250, ml: 5, total: 120 },
    "Azitromicina 200 mg/5 mL": { mg: 200, ml: 5, total: 30 },
    "Cefadroxilo 250 mg/5 mL": { mg: 250, ml: 5, total: 60 },
    "Levetiracetam 500 mg/5 mL": { mg: 500, ml: 5, total: 300 },
    "Paracetamol 120 mg/5 mL": { mg: 120, ml: 5, total: 60 },
    "N-Acetil-Cisteína 100 mg/mL": { mg: 100, ml: 1, total: 60 },
    "Sulfato Ferroso 125 mg/1 mL": { mg: 125, ml: 1, total: 30, gotas: "" },
    "Sulfato de Zinc 5 mg/1 mL": { mg: 5, ml: 1, total: 30, gotas: "" },
    "Vitamina ACD 2500 UI/1 mL": { mg: 2500, ml: 1, total: 30, gotas: "" },
    "Risperidona 1 mg/mL": { mg: 1, ml: 1, total: 30, gotas: "" },
    "Tramadol 100 mg/1 mL": { mg: 100, ml: 1, total: 10, gotas: "" },
    "BioGaia (Probiótico)": { biogaia: true }
};

window.CALC_CURRENT_MODE = 'PESO';
window.calcInputActivo = null;

window.abrirCalculadoraModal = function () {
    let overlay = document.getElementById('modalCalcOverlay');
    const isIframeVersion = overlay && overlay.innerHTML.includes('iframeCalculadora');

    if (!overlay || isIframeVersion) {
        if (isIframeVersion) overlay.remove();

        overlay = document.createElement("div");
        overlay.id = "modalCalcOverlay";
        overlay.className = "modal-overlay";
        overlay.style.cssText = "z-index: 999999; background: rgba(0,0,0,0.6); backdrop-filter: blur(4px);";

        overlay.innerHTML = `
          <style>
            #modalCalcBox {
              width: 95%; max-width: 850px; height: 88vh;
              background: var(--bg-gradient);
              border-radius: 24px; position: relative; overflow-y: auto; overflow-x: hidden;
              box-shadow: 0 25px 50px rgba(0,0,0,0.5);
              border: 1px solid var(--glass-border);
              display: flex; flex-direction: column;
              scrollbar-width: none; user-select: none;
            }
            #modalCalcBox::-webkit-scrollbar { display: none !important; }

            #modalCalcBox .calc-close-btn {
              position: absolute; top: 15px; right: 15px; z-index: 10000;
              background: rgba(0,0,0,0.6); color: white; border: none;
              border-radius: 50%; width: 36px; height: 36px; cursor: pointer;
              display: flex; justify-content: center; align-items: center;
              backdrop-filter: blur(10px); transition: 0.2s;
            }
            #modalCalcBox .calc-close-btn:hover { transform: scale(1.08); background: rgba(255,82,82,0.8); }

            #modalCalcBox .calc-top-bar {
              position: sticky; top: 0; z-index: 1000; padding: 15px 20px;
              border-bottom: 1px solid var(--glass-border); border-radius: 0 0 16px 16px;
              background: var(--panel-bg); backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
            }
            #modalCalcBox .calc-header-container { display: flex; justify-content: center; align-items: center; }
            #modalCalcBox .calc-app-title { display: flex; align-items: center; gap: 10px; color: var(--accent-green); }
            #modalCalcBox .calc-app-title h2 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 1px; color: var(--accent-green); }

            #modalCalcBox .calc-tabs {
              display: flex; justify-content: space-around; margin-top: 15px;
              font-size: 10px; font-weight: bold; color: var(--text-muted); gap: 8px; padding: 0 10px;
            }
            #modalCalcBox .calc-tab {
              flex: 1; text-align: center; cursor: pointer; padding: 10px 5px;
              border-radius: 12px; border: 1px solid transparent; background: transparent;
              transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
              display: flex; flex-direction: column; align-items: center; gap: 6px;
            }
            #modalCalcBox .calc-tab:hover {
              border-color: var(--accent-blue); background: rgba(64, 196, 255, 0.1);
              transform: translateY(-4px); box-shadow: 0 8px 15px rgba(0,0,0,0.2); color: var(--text-main);
            }
            #modalCalcBox .calc-tab.active {
              color: var(--accent-blue); border-color: var(--accent-blue);
              background: rgba(64, 196, 255, 0.2); transform: translateY(-4px);
              box-shadow: 0 8px 15px rgba(0,0,0,0.3);
            }

            #modalCalcBox .calc-main-layout {
              display: flex; gap: 20px; padding: 20px; max-width: 850px; width: 100%;
              margin: 0 auto; align-items: flex-start; box-sizing: border-box;
            }
            #modalCalcBox .calc-left-column { flex: 1; display: flex; flex-direction: column; min-width: 0; }
            #modalCalcBox .calc-right-column { width: 300px; position: sticky; top: 135px; flex-shrink: 0; }

            #modalCalcBox .calc-card { padding: 25px; margin-bottom: 20px; width: 100%; box-sizing: border-box; }
            #modalCalcBox .calc-mode-section { width: 100%; opacity: 1; transform: translateY(0); transition: all 0.4s ease; }
            #modalCalcBox .calc-mode-section.hidden { opacity: 0; transform: translateY(-10px); display: none; }

            #modalCalcBox .calc-row { display: flex; gap: 15px; width: 100%; align-items: flex-end; }
            #modalCalcBox .calc-col { flex: 1; min-width: 0; }

            #modalCalcBox label {
              display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700;
              color: var(--accent-blue); text-transform: uppercase; margin-bottom: 8px;
            }
            #modalCalcBox .calc-pill {
              display: flex; align-items: center; background: var(--input-bg); border: 1px solid var(--glass-border);
              border-radius: 8px; padding: 0 12px; margin-bottom: 20px; height: 46px; transition: 0.2s; width: 100%; box-sizing: border-box;
            }
            #modalCalcBox .calc-pill.focused {
              border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgba(64, 196, 255, 0.3);
            }
            #modalCalcBox .calc-pill input, #modalCalcBox .calc-pill select {
              flex: 1; border: none; background: transparent; color: var(--text-main);
              font-size: 15px; outline: none; font-weight: 700; width: 100%; text-align: center;
            }
            #modalCalcBox .calc-mi-icon { font-size: 18px; color: var(--accent-blue); margin-right: 8px; }

            #modalCalcBox .calc-result-box {
              margin-top: 20px; padding: 15px; border-radius: 12px; text-align: center;
              font-size: 14px; font-weight: 700; display: none; line-height: 1.5;
              border: 2px solid transparent; background: rgba(0,0,0,0.2);
            }
            body.light-theme #modalCalcBox .calc-result-box { background: rgba(255,255,255,0.6); }
            #modalCalcBox .res-green { color: var(--accent-green); border-color: var(--accent-green); }
            #modalCalcBox .res-blue { color: var(--accent-blue); border-color: var(--accent-blue); }

            #modalCalcBox .keypad-container { padding: 20px; display: flex; flex-direction: column; gap: 12px; }
            #modalCalcBox .keypad-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
            #modalCalcBox .key-btn {
              background: var(--key-bg); border: 1px solid var(--glass-border); border-radius: 10px;
              color: var(--text-main); font-size: 22px; font-weight: 700; height: 60px;
              display: flex; justify-content: center; align-items: center; cursor: pointer;
              box-shadow: 0 4px 6px rgba(0,0,0,0.1); user-select: none; transition: 0.1s;
            }
            #modalCalcBox .key-btn:active { transform: scale(0.92); background: var(--key-active); }
            #modalCalcBox .key-btn.action-key { background: rgba(64, 196, 255, 0.15); color: var(--accent-blue); font-size: 18px; }
            #modalCalcBox .key-btn.del-key { background: rgba(255, 82, 82, 0.15); color: var(--accent-red); }
            #modalCalcBox .key-btn.key-next {
              grid-column: span 3; background: var(--accent-green); color: #000;
              font-size: 16px; font-weight: 900; gap: 8px;
            }
          </style>

          <div id="modalCalcBox">
            <button class="calc-close-btn" onclick="window.cerrarCalculadoraModal()" title="Cerrar">
              <span class="material-icons-round">close</span>
            </button>

            <div class="calc-top-bar">
              <div class="calc-header-container">
                <div class="calc-app-title">
                  <span class="material-icons-round">calculate</span>
                  <h2>Calculadora Clínica</h2>
                </div>
              </div>
              <div class="calc-tabs">
                <div class="calc-tab active" id="calcBtnPeso" onclick="window.calcSetMode('PESO')"><span class="material-icons-round">balance</span>PESO</div>
                <div class="calc-tab" id="calcBtnFija" onclick="window.calcSetMode('FIJA')"><span class="material-icons-round">av_timer</span>FIJA</div>
                <div class="calc-tab" id="calcBtnJarabe" onclick="window.calcSetMode('JARABE')"><span class="material-icons-round">water_drop</span>GOTAS</div>
                <div class="calc-tab" id="calcBtnStock" onclick="window.calcSetMode('STOCK')"><span class="material-icons-round">inventory</span>STOCK</div>
                <div class="calc-tab" id="calcBtnClinica" onclick="window.calcSetMode('CLINICA')"><span class="material-icons-round">medical_services</span>CLÍNICA</div>
                <div class="calc-tab" id="calcBtnEsquema" onclick="window.calcSetMode('ESQUEMA')"><span class="material-icons-round">trending_down</span>ESQUEMA</div>
              </div>
            </div>

            <div class="calc-main-layout">
              <div class="calc-left-column">
                
                <!-- SECCIÓN 1: INFUSIÓN (PESO / FIJA) -->
                <div id="calcSectionInfusion" class="calc-mode-section">
                  <div class="calc-card glass-panel">
                    <div id="calcWrapperPeso">
                      <label>Peso del Paciente</label>
                      <div class="calc-pill">
                        <span class="material-icons-round calc-mi-icon">monitor_weight</span>
                        <input type="text" inputmode="decimal" id="calc_peso" placeholder="Ej: 70">
                      </div>
                    </div>

                    <div class="calc-row">
                      <div class="calc-col" style="flex: 2;">
                        <label id="calc_lblDosis">Dosis (mcg/kg/h)</label>
                        <div class="calc-pill">
                          <span class="material-icons-round calc-mi-icon">speed</span>
                          <input type="text" inputmode="decimal" id="calc_dosis" placeholder="0.7">
                        </div>
                      </div>
                      <div id="calc_colUnidad" class="calc-col" style="flex: 1.2;">
                        <label>Unidad</label>
                        <div class="calc-pill">
                          <select id="calc_unidadTiempo" onchange="window.calcActualizarEtiquetas()">
                            <option value="h">/ h</option>
                            <option value="m">/ min (γ)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div class="calc-row">
                      <div class="calc-col" style="flex: 2;">
                        <label id="calc_lblConc">Conc. Ampolla (mcg)</label>
                        <div class="calc-pill">
                          <span class="material-icons-round calc-mi-icon">vaccines</span>
                          <input type="text" inputmode="decimal" id="calc_concentracion" placeholder="200">
                        </div>
                      </div>
                      <div id="calc_colUnidadConc" class="calc-col" style="flex: 1.2;">
                        <label>Unidad</label>
                        <div class="calc-pill">
                          <select id="calc_unidadConc" onchange="window.calcActualizarEtiquetas()">
                            <option value="mcg">mcg</option>
                            <option value="mg">mg</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <button class="btn-action" onclick="window.calcCalcularStock()">
                      <span class="material-icons-round">inventory_2</span> CALCULAR STOCK 24H
                    </button>
                    <div id="calc_resAmp" class="calc-result-box res-green"></div>
                  </div>
                  
                  <div class="calc-card glass-panel">
                    <label>Volumen Mezcla (ml)</label>
                    <div class="calc-pill">
                      <span class="material-icons-round calc-mi-icon">water_drop</span>
                      <input type="text" inputmode="decimal" id="calc_volumen" value="100">
                    </div>
                    <button class="btn-action" style="background: var(--accent-blue);" onclick="window.calcCalcularBomba()">
                      <span class="material-icons-round">settings_input_component</span> CALCULAR BOMBA Y GOTEO
                    </button>
                    <div id="calc_resBomba" class="calc-result-box res-blue"></div>
                  </div>
                </div>

                <!-- SECCIÓN 2: JARABES Y GOTAS -->
                <div id="calcSectionJarabe" class="calc-mode-section hidden">
                  <div class="calc-card glass-panel">
                    <div style="background: rgba(64,196,255,0.05); padding: 15px 15px 1px 15px; border-radius: 12px; margin-bottom: 20px; border: 1px dashed var(--glass-border);">
                      <label style="color: var(--text-main); font-size: 10px; margin-bottom: 10px;">CÁLCULO PEDIÁTRICO (OPCIONAL)</label>
                      <div class="calc-row">
                        <div class="calc-col">
                          <label>Peso Paciente</label>
                          <div class="calc-pill"><span class="material-icons-round calc-mi-icon">child_care</span><input type="text" inputmode="decimal" id="calc_jarabePesoNino" placeholder="kg"></div>
                        </div>
                        <div class="calc-col">
                          <label>Indicación médica</label>
                          <div class="calc-pill"><input type="text" inputmode="decimal" id="calc_jarabeMgKg" placeholder="mg/kg"></div>
                        </div>
                      </div>
                    </div>

                    <label>Fármaco (Líquidos y Gotas)</label>
                    <div class="calc-pill">
                      <span class="material-icons-round calc-mi-icon">list</span>
                      <select id="calc_selectJarabe" onchange="window.calcAutoCompletarJarabe()">
                        <option value="">Manual / Otro...</option>
                      </select>
                    </div>
                    <div class="calc-row" id="calc_rowJarabeConc">
                      <div class="calc-col"><label id="calc_lblJarabeMg">Conc. (mg)</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_jarabeMg" placeholder="mg"></div></div>
                      <div class="calc-col"><label>En (mL)</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_jarabeMl" placeholder="mL"></div></div>
                    </div>
                    <div class="calc-row">
                      <div class="calc-col" id="calc_colJarabeTotal"><label>Frasco (mL)</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_jarabeTotal" placeholder="60"></div></div>
                      <div class="calc-col"><label>Frec. (Hrs)</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_jarabeFrec" placeholder="8"></div></div>
                    </div>
                    
                    <div class="calc-row">
                      <div class="calc-col" style="flex: 2;">
                        <label id="calc_lblDosisReq">Dosis Requerida</label>
                        <div class="calc-pill">
                          <span class="material-icons-round calc-mi-icon">assignment</span>
                          <input type="text" inputmode="decimal" id="calc_jarabeDosis" placeholder="Ej: 100">
                        </div>
                      </div>
                      <div class="calc-col" style="flex: 1;" id="calc_colUnidadJarabe">
                        <label>En</label>
                        <div class="calc-pill">
                          <select id="calc_unidadJarabe">
                            <option value="mg">mg</option>
                            <option value="ml">mL</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div class="calc-row" id="calc_rowGoteroFactor">
                      <div class="calc-col">
                        <label style="color: var(--accent-red);">Gotas por 1 mL (Ver envase)</label>
                        <div class="calc-pill" style="border-color: var(--accent-red);">
                          <span class="material-icons-round calc-mi-icon" style="color: var(--accent-red);">opacity</span>
                          <input type="text" inputmode="decimal" id="calc_jarabeFactorGotas" placeholder="Ej: 20">
                        </div>
                      </div>
                    </div>

                    <button class="btn-action" style="background: var(--accent-green); color: #000;" onclick="window.calcCalcularJarabe()">CALCULAR DOSIS</button>
                    <div id="calc_resJarabe" class="calc-result-box res-blue"></div>
                  </div>
                </div>

                <!-- SECCIÓN 3: STOCK INHALADORES -->
                <div id="calcSectionStock" class="calc-mode-section hidden">
                  <div class="calc-card glass-panel">
                    <label>Medicamento</label>
                    <div class="calc-pill">
                      <span class="material-icons-round calc-mi-icon">medication</span>
                      <select id="calc_selectMed" onchange="window.calcCargarDatosMed()"><option value="">Seleccione fármaco...</option></select>
                    </div>
                    <label id="calc_lblStockDosis">Puffs por vez</label>
                    <div class="calc-pill">
                      <span class="material-icons-round calc-mi-icon">auto_fix_high</span>
                      <input type="text" inputmode="decimal" id="calc_cantVez" placeholder="Ej: 2">
                    </div>
                    <label>Frecuencia (Horas)</label>
                    <div class="calc-pill">
                      <span class="material-icons-round calc-mi-icon">schedule</span>
                      <input type="text" inputmode="decimal" id="calc_frecHoras" placeholder="Ej: 8">
                    </div>
                    <label>Capacidad Envase</label>
                    <div class="calc-pill">
                      <span class="material-icons-round calc-mi-icon">inventory</span>
                      <input type="text" inputmode="decimal" id="calc_totalEnvase" readonly style="opacity:0.5">
                    </div>
                    <button class="btn-action" onclick="window.calcCalcularDuracion()">CALCULAR AUTONOMÍA</button>
                    <div id="calc_resInhala" class="calc-result-box res-green"></div>
                  </div>
                </div>

                <!-- SECCIÓN 4: CLÍNICA (RENAL Y BSA) -->
                <div id="calcSectionClinica" class="calc-mode-section hidden">
                  <div class="calc-card glass-panel">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 15px;">
                       <span class="material-icons-round" style="color: var(--accent-blue);">water_drop</span>
                       <h3 style="margin:0; color: var(--accent-blue); font-size: 15px;">Aclaramiento Renal (Cockcroft-Gault)</h3>
                    </div>
                    <div class="calc-row">
                      <div class="calc-col"><label>Edad</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_edadCr" placeholder="Años"></div></div>
                      <div class="calc-col"><label>Peso</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_pesoCr" placeholder="kg"></div></div>
                    </div>
                    <div class="calc-row">
                      <div class="calc-col"><label>Creatinina Sérica</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_creaCr" placeholder="mg/dL"></div></div>
                      <div class="calc-col"><label>Sexo</label>
                        <div class="calc-pill">
                          <select id="calc_sexoCr"><option value="M">Hombre</option><option value="F">Mujer</option></select>
                        </div>
                      </div>
                    </div>
                    <button class="btn-action" onclick="window.calcCalcularRenal()">CALCULAR CLCR</button>
                    <div id="calc_resRenal" class="calc-result-box res-blue"></div>
                  </div>

                  <div class="calc-card glass-panel">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 15px;">
                       <span class="material-icons-round" style="color: var(--accent-green);">accessibility_new</span>
                       <h3 style="margin:0; color: var(--accent-green); font-size: 15px;">Superficie Corporal (Mosteller)</h3>
                    </div>
                    <div class="calc-row">
                      <div class="calc-col"><label>Peso</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_pesoBsa" placeholder="kg"></div></div>
                      <div class="calc-col"><label>Estatura</label><div class="calc-pill"><input type="text" inputmode="decimal" id="calc_alturaBsa" placeholder="cm"></div></div>
                    </div>
                    <button class="btn-action" style="background: var(--accent-green); color:#000;" onclick="window.calcCalcularBSA()">CALCULAR BSA</button>
                    <div id="calc_resBsa" class="calc-result-box res-green"></div>
                  </div>
                </div>

                <!-- SECCIÓN 5: ESQUEMA DE DESESCALADA (TAPERING) -->
                <div id="calcSectionEsquema" class="calc-mode-section hidden">
                  <div class="calc-card glass-panel" style="padding: 20px;">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 20px;">
                       <span class="material-icons-round" style="color: var(--accent-blue); font-size: 24px;">trending_down</span>
                       <h3 style="margin:0; color: var(--text-main); font-size: 16px; font-weight: 900; text-transform: uppercase;">Esquema de Desescalada</h3>
                    </div>
                    
                    <div style="background: rgba(64,196,255,0.05); padding: 15px; border-radius: 12px; margin-bottom: 20px; border: 1px dashed var(--glass-border);">
                      <label style="margin-bottom: 10px;">Fármaco Base (Tapering)</label>
                      <div class="calc-pill" style="margin-bottom: 0;">
                        <span class="material-icons-round calc-mi-icon">medication</span>
                        <select id="calc_esquemaFarmacoBase" style="font-weight: 900; color: var(--accent-blue);">
                          <option value="prednisona">Prednisona</option>
                        </select>
                      </div>
                    </div>

                    <div id="calc_esquemaContenedor"></div>

                    <button class="btn-action" style="background: transparent; color: var(--text-main); border: 2px dashed var(--glass-border); margin-bottom: 20px; box-shadow: none;" onclick="window.calcAgregarFilaEsquema()">
                      <span class="material-icons-round" style="color: var(--accent-blue);">add_circle</span> AÑADIR ESCALÓN
                    </button>

                    <button class="btn-action" style="background: linear-gradient(135deg, #00e676, #00c853); color:#000;" onclick="window.calcCalcularEsquema(true)">
                      <span class="material-icons-round">calculate</span> CALCULAR ESQUEMA TOTAL
                    </button>

                    <div id="calc_resEsquema" class="calc-result-box res-green" style="text-align: left; padding: 20px;"></div>
                  </div>
                </div>

              </div>

              <!-- COLUMNA DERECHA: TECLADO CLÍNICO -->
              <div class="calc-right-column">
                <div class="keypad-container glass-panel">
                  <div style="text-align: center; font-size: 11px; font-weight: 700; color: var(--text-muted); letter-spacing: 1px; margin-bottom: 5px;">TECLADO CLÍNICO</div>
                  <div class="keypad-grid">
                    <div class="key-btn" onmousedown="window.calcTeclear('1', event)">1</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('2', event)">2</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('3', event)">3</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('4', event)">4</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('5', event)">5</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('6', event)">6</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('7', event)">7</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('8', event)">8</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('9', event)">9</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('.', event)">.</div>
                    <div class="key-btn" onmousedown="window.calcTeclear('0', event)">0</div>
                    <div class="key-btn action-key" onmousedown="window.calcTeclear('00', event)">00</div>
                    
                    <div class="key-btn action-key" onmousedown="window.calcTeclear('C', event)">C</div>
                    <div class="key-btn del-key" style="grid-column: span 2;" onmousedown="window.calcTeclear('DEL', event)"><span class="material-icons-round">backspace</span></div>
                    
                    <div class="key-btn key-next" onmousedown="window.calcSiguienteCelda(event)">
                      SIGUIENTE <span class="material-icons-round" style="font-size: 18px;">arrow_forward</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        `;
        document.body.appendChild(overlay);

        // Poblar selectores de la calculadora
        const sStock = document.getElementById('calc_selectMed');
        const sJar = document.getElementById('calc_selectJarabe');
        for (let m in CALC_DB_MEDS) sStock.appendChild(new Option(m, m));
        for (let j in CALC_DB_LIQUIDOS) sJar.appendChild(new Option(j, j));

        // Inicializar primer escalón de Prednisona
        window.calcAgregarFilaEsquema();

        // Escuchador de foco exclusivo para iluminar las píldoras de la calculadora
        document.getElementById('modalCalcBox').addEventListener('focusin', function (e) {
            if (e.target.tagName === 'INPUT' && (e.target.type === 'text' || e.target.type === 'number')) {
                window.calcInputActivo = e.target;
                document.querySelectorAll('#modalCalcBox .calc-pill').forEach(p => p.classList.remove('focused'));
                const pill = window.calcInputActivo.closest('.calc-pill');
                if (pill) pill.classList.add('focused');
            }
        });
    }

    // 🌟 SINCRONIZACIÓN AUTOMÁTICA DE PESO Y EDAD DESDE EL PERFIL ACTIVO
    const pesoPaciente = document.getElementById('peso') ? parseFloat(document.getElementById('peso').value) : NaN;
    if (!isNaN(pesoPaciente) && pesoPaciente > 0) {
        document.getElementById('calc_peso').value = pesoPaciente;
        document.getElementById('calc_jarabePesoNino').value = pesoPaciente;
        document.getElementById('calc_pesoCr').value = pesoPaciente;
        document.getElementById('calc_pesoBsa').value = pesoPaciente;
    }

    const edadRaw = document.getElementById('genero') ? document.getElementById('genero').value : "";
    const edadMatch = edadRaw.match(/(\d+)/);
    if (edadMatch && !edadRaw.toLowerCase().includes('m')) {
        document.getElementById('calc_edadCr').value = edadMatch[1];
    }

    overlay.style.display = 'flex';
    setTimeout(() => {
        overlay.classList.add('show');
        overlay.style.opacity = '1';
        const primerInput = document.querySelector('#modalCalcBox .calc-mode-section:not(.hidden) input:not([readonly])');
        if (primerInput) primerInput.focus();
    }, 10);
};

window.cerrarCalculadoraModal = function () {
    const overlay = document.getElementById('modalCalcOverlay');
    if (!overlay) return;
    overlay.classList.remove('show');
    overlay.style.opacity = '0';
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
};

// TECLADO CLÍNICO INTERNO
window.calcTeclear = function (valor, evento) {
    if (evento) evento.preventDefault();
    if (!window.calcInputActivo) return;

    if (valor === 'C') {
        window.calcInputActivo.value = '';
    } else if (valor === 'DEL') {
        window.calcInputActivo.value = window.calcInputActivo.value.slice(0, -1);
    } else {
        if (valor === '.') {
            if (window.calcInputActivo.value.includes('.')) return;
            if (window.calcInputActivo.value === '') {
                window.calcInputActivo.value = '0.';
                window.calcInputActivo.dispatchEvent(new Event('input', { bubbles: true }));
                return;
            }
        }
        window.calcInputActivo.value += valor;
    }
    window.calcInputActivo.dispatchEvent(new Event('input', { bubbles: true }));
};

window.calcSiguienteCelda = function (evento) {
    if (evento) evento.preventDefault();
    const seccionActiva = document.querySelector('#modalCalcBox .calc-mode-section:not(.hidden)');
    if (!seccionActiva) return;
    const inputs = Array.from(seccionActiva.querySelectorAll('input:not([readonly])')).filter(el => el.offsetParent !== null);

    if (!window.calcInputActivo) {
        if (inputs.length > 0) inputs[0].focus();
        return;
    }

    const indexActual = inputs.indexOf(window.calcInputActivo);
    if (indexActual > -1 && indexActual < inputs.length - 1) {
        inputs[indexActual + 1].focus();
    } else {
        window.calcInputActivo.blur();
        if (window.CALC_CURRENT_MODE === 'PESO' || window.CALC_CURRENT_MODE === 'FIJA') {
            window.calcCalcularStock();
            window.calcCalcularBomba();
        } else if (window.CALC_CURRENT_MODE === 'JARABE') {
            window.calcCalcularJarabe();
        } else if (window.CALC_CURRENT_MODE === 'STOCK') {
            window.calcCalcularDuracion();
        } else if (window.CALC_CURRENT_MODE === 'CLINICA') {
            window.calcCalcularRenal();
            window.calcCalcularBSA();
        } else if (window.CALC_CURRENT_MODE === 'ESQUEMA') {
            window.calcCalcularEsquema(true);
        }
    }
};

// NAVEGACIÓN DE PESTAÑAS Y ETIQUETAS DE LA CALCULADORA
window.calcActualizarEtiquetas = function () {
    const t = document.getElementById('calc_unidadTiempo').value;
    const c = document.getElementById('calc_unidadConc').value;
    if (window.CALC_CURRENT_MODE === 'PESO') {
        document.getElementById('calc_lblDosis').innerText = t === 'm' ? 'Dosis (mcg/kg/min)' : 'Dosis (mcg/kg/h)';
        document.getElementById('calc_lblConc').innerText = `Conc. Ampolla (${c})`;
    } else if (window.CALC_CURRENT_MODE === 'FIJA') {
        document.getElementById('calc_lblDosis').innerText = t === 'm' ? 'Dosis (mg/min)' : 'Dosis (mg/h)';
        document.getElementById('calc_lblConc').innerText = 'Conc. Ampolla (mg)';
    }
};

window.calcSetMode = function (mode) {
    window.CALC_CURRENT_MODE = mode;
    ['calcBtnPeso', 'calcBtnFija', 'calcBtnJarabe', 'calcBtnStock', 'calcBtnClinica', 'calcBtnEsquema'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('active');
    });

    let tabId = mode === 'JARABE' ? 'Jarabe' : (mode === 'CLINICA' ? 'Clinica' : (mode === 'ESQUEMA' ? 'Esquema' : mode.charAt(0) + mode.slice(1).toLowerCase()));
    const btnActivo = document.getElementById('calcBtn' + tabId);
    if (btnActivo) btnActivo.classList.add('active');

    document.getElementById('calcSectionInfusion').classList.toggle('hidden', mode !== 'PESO' && mode !== 'FIJA');
    document.getElementById('calcSectionJarabe').classList.toggle('hidden', mode !== 'JARABE');
    document.getElementById('calcSectionStock').classList.toggle('hidden', mode !== 'STOCK');
    document.getElementById('calcSectionClinica').classList.toggle('hidden', mode !== 'CLINICA');
    document.getElementById('calcSectionEsquema').classList.toggle('hidden', mode !== 'ESQUEMA');

    document.querySelectorAll('#modalCalcBox .calc-result-box').forEach(el => el.style.display = 'none');

    const wp = document.getElementById('calcWrapperPeso');
    const colU = document.getElementById('calc_colUnidad');
    const colUC = document.getElementById('calc_colUnidadConc');

    if (mode === 'FIJA') {
        wp.style.display = 'none';
        colU.style.display = 'block';
        colUC.style.display = 'none';
        window.calcActualizarEtiquetas();
    } else if (mode === 'PESO') {
        wp.style.display = 'block';
        colU.style.display = 'block';
        colUC.style.display = 'block';
        window.calcActualizarEtiquetas();
    }

    setTimeout(() => {
        const primerInput = document.querySelector('#modalCalcBox .calc-mode-section:not(.hidden) input:not([readonly])');
        if (primerInput) primerInput.focus();
    }, 80);
};

window.calcMostrarResultado = function (elementId, htmlContent) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.innerHTML = htmlContent;
    el.style.display = 'block';
    el.classList.remove('pop-anim');
    void el.offsetWidth;
    el.classList.add('pop-anim');
};

// FÓRMULAS MATEMÁTICAS Y CLÍNICAS
window.calcCalcularStock = function () {
    const d = parseFloat(document.getElementById('calc_dosis').value);
    let c = parseFloat(document.getElementById('calc_concentracion').value);
    const p = parseFloat(document.getElementById('calc_peso').value) || 1;
    if (isNaN(d) || isNaN(c) || c <= 0) return;

    const unidadT = document.getElementById('calc_unidadTiempo').value;
    const unidadC = document.getElementById('calc_unidadConc').value;
    const factorMinuto = (unidadT === 'm') ? 60 : 1;

    let total;
    if (window.CALC_CURRENT_MODE === 'PESO') {
        if (unidadC === 'mg') c = c * 1000;
        total = d * p * factorMinuto * 24;
    } else {
        total = d * factorMinuto * 24;
    }

    const html = `Total Demanda 24h: <b>${total.toFixed(1)} ${window.CALC_CURRENT_MODE === 'PESO' ? 'mcg' : 'mg'}</b><br>💊 Ampollas a dispensar: <b>${(total / c).toFixed(2)}</b>`;
    window.calcMostrarResultado('calc_resAmp', html);
};

window.calcCalcularBomba = function () {
    const d = parseFloat(document.getElementById('calc_dosis').value);
    let c = parseFloat(document.getElementById('calc_concentracion').value);
    const v = parseFloat(document.getElementById('calc_volumen').value);
    const p = parseFloat(document.getElementById('calc_peso').value) || 1;
    if (isNaN(d) || isNaN(c) || isNaN(v) || v <= 0 || c <= 0) return;

    const unidadT = document.getElementById('calc_unidadTiempo').value;
    const unidadC = document.getElementById('calc_unidadConc').value;
    const factorMinuto = (unidadT === 'm') ? 60 : 1;

    if (window.CALC_CURRENT_MODE === 'PESO' && unidadC === 'mg') c = c * 1000;

    let uniHora = (window.CALC_CURRENT_MODE === 'PESO') ? (d * p * factorMinuto) : (d * factorMinuto);
    const velocidad = uniHora / (c / v);
    const macrogotas = Math.round(velocidad / 3);
    const microgotas = Math.round(velocidad);

    const html = `
      🚀 Velocidad Bomba: <b style="font-size: 18px;">${velocidad.toFixed(1)} ml/h</b><br>
      <span style="opacity:0.8; font-size:12px;">Gravedad: <b>${macrogotas}</b> macrogotas/min o <b>${microgotas}</b> microgotas/min</span>
    `;
    window.calcMostrarResultado('calc_resBomba', html);
};

window.calcCargarDatosMed = function () {
    const med = document.getElementById('calc_selectMed').value;
    if (!med) return;
    document.getElementById('calc_totalEnvase').value = CALC_DB_MEDS[med];
    document.getElementById('calc_lblStockDosis').innerText = med.includes("Valproico") || med.includes("Acetil") ? "Dosis (mL)" : "Puffs por vez";
};

window.calcAutoCompletarJarabe = function () {
    const val = document.getElementById('calc_selectJarabe').value;
    const j = CALC_DB_LIQUIDOS[val];
    const isBioGaia = val === "BioGaia (Probiótico)";

    const rowConc = document.getElementById('calc_rowJarabeConc');
    const colTotal = document.getElementById('calc_colJarabeTotal');
    const colUnidadJarabe = document.getElementById('calc_colUnidadJarabe');
    const rowGoteroFactor = document.getElementById('calc_rowGoteroFactor');
    const lblMg = document.getElementById('calc_lblJarabeMg');
    const lblDosis = document.getElementById('calc_lblDosisReq');

    if (isBioGaia) {
        rowConc.style.display = 'none';
        colTotal.style.display = 'none';
        colUnidadJarabe.style.display = 'none';
        rowGoteroFactor.style.display = 'none';
        lblDosis.innerText = 'Gotas por vez';
        document.getElementById('calc_jarabeFrec').value = 24;
        document.getElementById('calc_jarabeDosis').placeholder = "Ej: 5";
        document.getElementById('calc_jarabeDosis').value = "";
    } else {
        rowConc.style.display = 'flex';
        colTotal.style.display = 'block';
        colUnidadJarabe.style.display = 'block';
        rowGoteroFactor.style.display = 'flex';
        let isUI = val.includes('UI');
        lblMg.innerText = isUI ? 'Conc. (UI)' : 'Conc. (mg)';
        lblDosis.innerText = 'Dosis Requerida';

        const unitSelect = document.getElementById('calc_unidadJarabe');
        unitSelect.options[0].text = isUI ? 'UI' : 'mg';

        if (j) {
            document.getElementById('calc_jarabeMg').value = j.mg;
            document.getElementById('calc_jarabeMl').value = j.ml;
            document.getElementById('calc_jarabeTotal').value = j.total;
            document.getElementById('calc_jarabeFactorGotas').value = j.gotas || "";
        } else {
            document.getElementById('calc_jarabeMg').value = "";
            document.getElementById('calc_jarabeMl').value = "";
            document.getElementById('calc_jarabeTotal').value = "";
            document.getElementById('calc_jarabeFactorGotas').value = "";
        }
        document.getElementById('calc_jarabeDosis').placeholder = "Ej: 100";
    }
};

window.calcCalcularJarabe = function () {
    const val = document.getElementById('calc_selectJarabe').value;
    const isBioGaia = val === "BioGaia (Probiótico)";
    let msg = '';

    if (isBioGaia) {
        const gotasVez = parseFloat(document.getElementById('calc_jarabeDosis').value);
        const frec = parseFloat(document.getElementById('calc_jarabeFrec').value);
        if (!gotasVez || !frec) return;
        const dias = 125 / (gotasVez * (24 / frec));
        msg = `💧 Administrar: <b>${gotasVez} gotas</b><br>⏳ Duración frasco: <b>${Math.floor(dias)} días</b>`;
    } else {
        const pNino = parseFloat(document.getElementById('calc_jarabePesoNino').value);
        const mgKg = parseFloat(document.getElementById('calc_jarabeMgKg').value);
        let inputValue = parseFloat(document.getElementById('calc_jarabeDosis').value);
        const unit = document.getElementById('calc_unidadJarabe').value;

        if (pNino > 0 && mgKg > 0) {
            inputValue = pNino * mgKg;
            document.getElementById('calc_jarabeDosis').value = inputValue.toFixed(1);
            document.getElementById('calc_unidadJarabe').value = 'mg';
        }

        const mgBase = parseFloat(document.getElementById('calc_jarabeMg').value);
        const mlBase = parseFloat(document.getElementById('calc_jarabeMl').value);
        const totalBottle = parseFloat(document.getElementById('calc_jarabeTotal').value);
        const hours = parseFloat(document.getElementById('calc_jarabeFrec').value);

        if (!mgBase || !mlBase || !inputValue) return;

        let mlDose = (unit === 'mg' || (pNino && mgKg)) ? (inputValue * mlBase) / mgBase : inputValue;
        let mgEq = (unit === 'mg' || (pNino && mgKg)) ? inputValue : (inputValue * mgBase) / mlBase;

        msg = `🚀 Administrar: <b style="font-size: 16px;">${mlDose.toFixed(2)} mL (cc)</b>`;

        if (unit === 'ml' && !(pNino && mgKg)) {
            const isUI = val.includes('UI');
            msg += `<br>⚖️ Dosis equivalente: <b>${mgEq.toFixed(1)} ${isUI ? 'UI' : 'mg'}</b>`;
        } else if (pNino && mgKg) {
            msg += `<br>⚖️ Requerimiento: <b>${mgEq.toFixed(1)} mg</b>`;
        }

        const factorGotas = parseFloat(document.getElementById('calc_jarabeFactorGotas').value) || 0;
        if (factorGotas > 0) {
            const cantGotas = Math.round(mlDose * factorGotas);
            msg += `<br>💧 Equivale a: <b>${cantGotas} gotas</b> <small style="opacity:0.8">(${factorGotas} gts/mL)</small>`;
        } else if (mlDose <= 3) {
            msg += `<br><small style="color: var(--accent-red);">⚠️ Indica cuántas gotas son 1 mL en el envase para ver equivalencia.</small>`;
        }

        if (totalBottle && hours) {
            msg += `<br>⏳ Duración frasco: <b>${Math.floor(totalBottle / (mlDose * (24 / hours)))} días</b>`;
        }
    }
    window.calcMostrarResultado('calc_resJarabe', msg);
};

window.calcCalcularDuracion = function () {
    const cant = parseFloat(document.getElementById('calc_cantVez').value);
    const horas = parseFloat(document.getElementById('calc_frecHoras').value);
    const total = parseFloat(document.getElementById('calc_totalEnvase').value);
    if (!cant || !horas || !total) return;

    const html = `⏳ Autonomía Estimada: <b style="font-size: 16px;">${Math.floor(total / ((24 / horas) * cant))} días</b><br>Capacidad total: ${total} unidades`;
    window.calcMostrarResultado('calc_resInhala', html);
};

window.calcCalcularRenal = function () {
    const e = parseFloat(document.getElementById('calc_edadCr').value);
    const p = parseFloat(document.getElementById('calc_pesoCr').value);
    const c = parseFloat(document.getElementById('calc_creaCr').value);
    const s = document.getElementById('calc_sexoCr').value;
    if (!e || !p || !c) return;

    let crcl = ((140 - e) * p) / (72 * c);
    if (s === 'F') crcl = crcl * 0.85;

    let estado = ""; let color = "";
    if (crcl >= 90) { estado = "Función Normal"; color = "#00e676"; }
    else if (crcl >= 60) { estado = "Deterioro Leve"; color = "#b2ff59"; }
    else if (crcl >= 30) { estado = "Deterioro Moderado"; color = "#ffeb3b"; }
    else if (crcl >= 15) { estado = "Deterioro Severo"; color = "#ff9800"; }
    else { estado = "Fallo Renal"; color = "#ff5252"; }

    window.calcMostrarResultado('calc_resRenal', `🩸 Clearance Creatinina: <b style="font-size: 18px;">${crcl.toFixed(1)} mL/min</b><br><span style="color: ${color}; font-size: 12px; font-weight: 800;">${estado.toUpperCase()}</span>`);
};

window.calcCalcularBSA = function () {
    const p = parseFloat(document.getElementById('calc_pesoBsa').value);
    const a = parseFloat(document.getElementById('calc_alturaBsa').value);
    if (!p || !a) return;

    const bsa = Math.sqrt((p * a) / 3600);
    window.calcMostrarResultado('calc_resBsa', `🧍 Superficie Corporal: <b style="font-size: 18px;">${bsa.toFixed(2)} m²</b>`);
};

// MOTOR DE DESESCALADA DE CORTICOIDES (TAPERING)
window.calcAgregarFilaEsquema = function () {
    const contenedor = document.getElementById('calc_esquemaContenedor');
    if (!contenedor) return;
    const filas = contenedor.querySelectorAll('.esquema-row');
    let fechaInicioSugerida = "";

    if (filas.length > 0) {
        const ultimaFila = filas[filas.length - 1];
        const ultimaFechaTermino = ultimaFila.querySelector('.eq-termino').value;
        if (ultimaFechaTermino) {
            let d = new Date(ultimaFechaTermino + "T12:00:00Z");
            d.setDate(d.getDate() + 1);
            fechaInicioSugerida = d.toISOString().split('T')[0];
        }
    } else {
        let d = new Date();
        const offset = d.getTimezoneOffset() * 60000;
        const localISOTime = (new Date(d - offset)).toISOString().slice(0, -1);
        fechaInicioSugerida = localISOTime.split('T')[0];
    }

    const numeroEscalon = filas.length + 1;
    const html = `
    <div class="esquema-row pop-anim" style="background: var(--panel-bg); border: 1px solid var(--glass-border); padding: 15px; border-radius: 12px; margin-bottom: 15px; position: relative;">
        <div style="position: absolute; top: -10px; left: 15px; background: var(--accent-blue); color: #fff; padding: 2px 8px; border-radius: 6px; font-size: 9px; font-weight: 900; letter-spacing: 1px;">ESCALÓN ${numeroEscalon}</div>
        <button onclick="this.closest('.esquema-row').remove(); window.calcCalcularEsquema(false);" style="position: absolute; right: 10px; top: 10px; background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 8px; width: 32px; height: 32px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s;"><span class="material-icons-round" style="font-size: 18px;">delete_outline</span></button>
        
        <div class="calc-row" style="margin-top: 8px; margin-bottom: 12px; padding-right: 35px;">
            <div class="calc-col">
                <label style="font-size: 9px;">Fecha Inicio</label>
                <div class="calc-pill" style="height: 38px; margin-bottom: 0;"><input type="date" class="eq-inicio" style="font-size: 13px; font-family: inherit; font-weight: 700; color: var(--accent-blue);" value="${fechaInicioSugerida}" onchange="window.calcCalcularEsquema(false)" required></div>
            </div>
            <div class="calc-col">
                <label style="font-size: 9px;">Fecha Término</label>
                <div class="calc-pill" style="height: 38px; margin-bottom: 0;"><input type="date" class="eq-termino" style="font-size: 13px; font-family: inherit; font-weight: 700; color: var(--accent-blue);" onchange="window.calcCalcularEsquema(false)" required></div>
            </div>
        </div>
        <div class="calc-row">
            <div class="calc-col" style="flex: 1.5;">
                <label style="font-size: 9px;">Dosis (mg)</label>
                <div class="calc-pill" style="height: 38px; margin-bottom: 0;"><input type="text" inputmode="decimal" class="eq-dosis" placeholder="Ej: 15" style="font-size: 15px;" oninput="window.calcCalcularEsquema(false)" required></div>
            </div>
            <div class="calc-col" style="flex: 1;">
                <label style="font-size: 9px;">Frecuencia</label>
                <div class="calc-pill" style="height: 38px; margin-bottom: 0;">
                    <select class="eq-frecuencia" style="font-size: 13px;" onchange="window.calcCalcularEsquema(false)">
                        <option value="1">c/24h</option>
                        <option value="2">c/12h</option>
                        <option value="3">c/8h</option>
                        <option value="4">c/6h</option>
                    </select>
                </div>
            </div>
        </div>
        <div class="subtotal-escalon" style="background: rgba(64, 196, 255, 0.05); border: 1px dashed rgba(64, 196, 255, 0.4); border-radius: 8px; padding: 10px; margin-top: 12px; font-size: 13px; text-align: center; color: var(--text-main); display: none; font-weight: 600;"></div>
    </div>`;

    const div = document.createElement('div');
    div.innerHTML = html.trim();
    contenedor.appendChild(div.firstChild);
};

window.calcCalcularEsquema = function (hacerScroll = true) {
    const filas = document.querySelectorAll('#calc_esquemaContenedor .esquema-row');
    const resBox = document.getElementById('calc_resEsquema');

    if (filas.length === 0) {
        window.calcMostrarResultado('calc_resEsquema', '<div style="color: var(--accent-red); text-align: center;">Agregue al menos un escalón de tratamiento.</div>');
        return;
    }

    let masaTotal = 0; let error = false;
    let opB_20mg_total = 0; let opB_5mg_total = 0;

    filas.forEach((fila) => {
        const inicio = fila.querySelector('.eq-inicio').value;
        const termino = fila.querySelector('.eq-termino').value;
        const dosisStr = fila.querySelector('.eq-dosis').value.replace(/,/g, '.');
        const dosis = parseFloat(dosisStr);
        const frec = parseFloat(fila.querySelector('.eq-frecuencia').value);
        const divSubtotal = fila.querySelector('.subtotal-escalon');

        if (!inicio || !termino || isNaN(dosis) || dosis <= 0) {
            error = true;
            divSubtotal.style.display = 'none';
        } else {
            const d1 = new Date(inicio + "T12:00:00Z");
            const d2 = new Date(termino + "T12:00:00Z");

            if (d2 < d1) {
                error = true;
                divSubtotal.style.display = 'block';
                divSubtotal.innerHTML = '<span style="color:var(--accent-red);">⚠️ Fechas inválidas</span>';
                return;
            }

            const diffTime = Math.abs(d2 - d1);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            const masaEscalon = dosis * frec * diffDays;
            masaTotal += masaEscalon;

            const dosisDiaria = dosis * frec;
            const comp20_diario = Math.floor(dosisDiaria / 10) * 0.5;
            const comp5_diario = Math.ceil((dosisDiaria % 10) / 5);

            opB_20mg_total += (comp20_diario * diffDays);
            opB_5mg_total += (comp5_diario * diffDays);

            const sA = Math.ceil(masaEscalon / 20);
            const sC = Math.ceil(masaEscalon / 5);
            const sB_20 = Math.ceil(comp20_diario * diffDays);
            const sB_5 = Math.ceil(comp5_diario * diffDays);

            divSubtotal.style.display = 'block';
            divSubtotal.innerHTML = `<span style="font-size: 15px; color: var(--accent-blue); font-weight: 900;">${masaEscalon} mg</span> &nbsp;➔&nbsp; <span style="color: var(--text-muted);"><b>${sA}</b> de 20mg &nbsp;|&nbsp; <b>${sC}</b> de 5mg &nbsp;|&nbsp;</span> <span style="color: var(--accent-green);">Mix: <b>${sB_20}</b>x20 + <b>${sB_5}</b>x5</span>`;
        }
    });

    if (error) {
        if (!hacerScroll) resBox.style.display = 'none';
        else window.calcMostrarResultado('calc_resEsquema', '<div style="color: var(--accent-red); text-align: center; font-size: 12px; font-weight: bold;">⚠️ Complete correctamente las fechas y dosis.</div>');
        return;
    }

    const op20 = Math.ceil(masaTotal / 20);
    const op5 = Math.ceil(masaTotal / 5);
    const max20 = Math.ceil(opB_20mg_total);
    const extra5 = Math.ceil(opB_5mg_total);

    const msg = `
        <div style="text-align: center; margin-bottom: 20px; border-bottom: 1px dashed var(--glass-border); padding-bottom: 15px;">
            <span style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; font-weight: 800; letter-spacing: 1px;">Masa Total Requerida</span><br>
            <b style="font-size: 28px; color: var(--accent-blue);">${masaTotal.toFixed(1)} mg</b>
        </div>
        <div style="display: flex; flex-direction: column; gap: 12px;">
            <div style="background: rgba(64,196,255,0.1); border: 1px solid var(--accent-blue); padding: 15px; border-radius: 12px; display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <span style="font-size: 10px; color: var(--accent-blue); font-weight: 900; display: block; margin-bottom: 2px;">OPCIÓN A (SOLO 20 MG)</span>
                    <span style="font-size: 13px; color: var(--text-main); font-weight: 600;">Entregar <b style="font-size: 18px; color: var(--accent-blue);">${op20}</b> comp. de 20 mg.</span>
                </div>
                <span class="material-icons-round" style="color: var(--accent-blue); opacity: 0.5; font-size: 32px;">medication</span>
            </div>
            <div style="background: rgba(0,230,118,0.1); border: 1px solid var(--accent-green); padding: 15px; border-radius: 12px; display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <span style="font-size: 10px; color: var(--accent-green); font-weight: 900; display: block; margin-bottom: 2px;">OPCIÓN B (ESQUEMA MIXTO)</span>
                    <span style="font-size: 13px; color: var(--text-main); font-weight: 600;">Entregar <b style="font-size: 18px; color: var(--accent-green);">${max20}</b> comp. de 20 mg + <b style="font-size: 18px; color: var(--accent-green);">${extra5}</b> comp. de 5 mg.</span>
                </div>
                <span class="material-icons-round" style="color: var(--accent-green); opacity: 0.5; font-size: 32px;">join_inner</span>
            </div>
            <div style="background: rgba(255,152,0,0.1); border: 1px solid #ff9800; padding: 15px; border-radius: 12px; display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <span style="font-size: 10px; color: #ff9800; font-weight: 900; display: block; margin-bottom: 2px;">OPCIÓN C (SOLO 5 MG)</span>
                    <span style="font-size: 13px; color: var(--text-main); font-weight: 600;">Entregar <b style="font-size: 18px; color: #ff9800;">${op5}</b> comp. de 5 mg.</span>
                </div>
                <span class="material-icons-round" style="color: #ff9800; opacity: 0.5; font-size: 32px;">medication</span>
            </div>
        </div>
    `;
    window.calcMostrarResultado('calc_resEsquema', msg);
    if (hacerScroll) setTimeout(() => { resBox.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, 100);
};

// ============================================================================
// 16. MODAL HISTÓRICO Y CÁPSULA DEL TIEMPO (LLAVE MAESTRA: N° FICHA + RUT CIFRADO)
// ============================================================================
window.abrirModalHistorico = async function () {
    const modal = document.getElementById("modal-historico");
    if (modal) {
        modal.style.display = "flex";
        setTimeout(() => modal.classList.add("show"), 10);

        document.getElementById("lista-egresos-recientes").innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 12px; margin-top: 10px;"><span class="material-icons-round" style="font-size: 24px; display: block; margin-bottom: 5px;">cloud_download</span>Conectando con el Archivo Histórico...</div>`;

        const inputBusqHist = document.getElementById("input-buscar-rut-historico");
        if (inputBusqHist) {
            inputBusqHist.value = "";
            inputBusqHist.placeholder = "Ingrese N° de Ficha Clínica o RUT...";
            inputBusqHist.oninput = function () {
                let raw = this.value.trim();
                // Si tiene más de 6 caracteres o incluye K/guion, formatear como RUT; si es corto, dejar como N° Ficha
                let limpio = raw.replace(/[^0-9kK]/g, '').toUpperCase();
                if (limpio.length >= 7 || raw.includes("-") || /K/i.test(raw)) {
                    this.value = limpio.length > 1 ? limpio.slice(0, -1) + '-' + limpio.slice(-1) : limpio;
                }
            };
        }

        try {
            const snap = await getDocs(collection(window.db, "archivo_historico"));
            let egresos = [];
            snap.forEach(documento => {
                const d = documento.data();
                d.idDocHistorico = documento.id;
                d.rutVisible = d.rut_Vault ? window.descifrarDatoSensible(d.rut_Vault) : (d.rut || "S/R");
                egresos.push(d);
            });

            egresos.sort((a, b) => {
                let dateA = new Date(a.ultimaModificacion || 0).getTime();
                let dateB = new Date(b.ultimaModificacion || 0).getTime();
                return dateB - dateA;
            });

            window.cacheEgresosHistoricos = egresos;
            const recientes = egresos.slice(0, 15);

            let html = "";
            if (recientes.length === 0) {
                html = `<div style="text-align:center; padding:10px; color:var(--text-muted); font-size:12px;">No hay egresos registrados en la base de datos.</div>`;
            } else {
                recientes.forEach(e => {
                    html += `<div class="lista-historica-item" onclick="window.cargarPerfilHistorico('${e.idDocHistorico}')">
                                <div>
                                    <strong style="display:block; color:var(--accent-blue); font-size:13px; text-transform:uppercase;">${e.nombre || 'PACIENTE SIN NOMBRE'}</strong>
                                    <span style="font-size:11px; color:var(--text-muted);">Ficha: <b>${e.ficha || 'S/F'}</b> | RUT: ${e.rutVisible} | Egreso: ${e.fechaEgreso || 'N/A'}</span>
                                </div>
                                <span class="material-icons-round" style="color:var(--text-muted); font-size:18px;">history</span>
                             </div>`;
                });
            }
            document.getElementById("lista-egresos-recientes").innerHTML = html;
        } catch (err) {
            console.error("Error al cargar historial:", err);
            document.getElementById("lista-egresos-recientes").innerHTML = `<div style="text-align:center; padding:10px; color:var(--accent-red); font-size:12px;">Error al cargar historial de Firestore.</div>`;
        }
    }
};

window.cerrarModalHistorico = function () {
    const modal = document.getElementById("modal-historico");
    if (modal) {
        modal.classList.remove("show");
        setTimeout(() => modal.style.display = "none", 400);
    }
};

window.ejecutarBusquedaHistorica = function () {
    const termino = document.getElementById("input-buscar-rut-historico").value.trim().toUpperCase();
    if (!termino) { alert("⚠️ Ingrese un N° de Ficha o un RUT para buscar."); return; }

    // Buscar en el caché descargado por Ficha exacta, ID de documento o RUT desencriptado
    const lista = window.cacheEgresosHistoricos || [];
    const hashBuscado = window.generarHashClinico(termino);
    const encontrado = lista.find(e =>
        (e.ficha && String(e.ficha).trim().toUpperCase() === termino) ||
        (e.idDocHistorico && e.idDocHistorico.toUpperCase() === `FICHA_${termino}`) ||
        (e.rutVisible && e.rutVisible.toUpperCase() === termino) ||
        (e.rut_Hash && e.rut_Hash === hashBuscado)
    );

    if (encontrado) {
        window.cargarPerfilHistorico(encontrado.idDocHistorico);
    } else {
        // Intento directo por ID en caso de que no estuviera en caché
        window.cargarPerfilHistorico(`FICHA_${termino}`);
    }
};

window.cargarPerfilHistorico = async function (idDocBuscado) {
    const modal = document.getElementById("modal-historico");
    const btn = modal.querySelector(".modal-actions .btn-validar");
    const textoOriginal = btn ? btn.innerText : "BUSCAR PACIENTE";
    if (btn) { btn.innerText = "BUSCANDO..."; btn.disabled = true; }

    try {
        const docRef = doc(window.db, "archivo_historico", idDocBuscado);
        const docSnap = await getDoc(docRef);

        if (btn) { btn.innerText = textoOriginal; btn.disabled = false; }

        if (docSnap.exists()) {
            const res = docSnap.data();
            const rutRecuperado = res.rut_Vault ? window.descifrarDatoSensible(res.rut_Vault) : (res.rut || "");
            window.cerrarModalHistorico();

            window.isModoHistorico = true;
            document.body.classList.add("modo-historico");

            const overlay = document.getElementById("loginOverlay");
            if (overlay) {
                overlay.style.opacity = "0";
                setTimeout(() => overlay.style.display = "none", 500);
            }

            const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
            if (usuario.nombre) {
                const displayNombre = document.getElementById("displayUserName");
                const displayRol = document.getElementById("displayUserRole");
                if (displayNombre) displayNombre.innerText = usuario.nombre;
                if (displayRol) displayRol.innerText = usuario.rol;
            }

            window.limpiarFormularioPerfil();

            document.getElementById("rut").value = rutRecuperado;
            document.getElementById("paciente").value = res.nombre || "";
            document.getElementById("peso").value = res.peso || "";
            document.getElementById("ficha").value = res.ficha || "";
            document.getElementById("fechaIngreso").value = res.fechaIngreso || "";
            document.getElementById("diagnostico").value = res.diagnostico || "";
            document.getElementById("alergiaPaciente").value = res.alergia || "";
            document.getElementById("genero").value = res.genero || "";

            const selectSrv = document.getElementById("servicio");
            selectSrv.innerHTML = `<option value="${res.servicio}">${res.servicio}</option>`;
            selectSrv.value = res.servicio;

            const selectCama = document.getElementById("cama");
            selectCama.innerHTML = `<option value="${res.cama}">${res.cama}</option>`;
            selectCama.value = res.cama;

            let maxDiasGuardados = res.fechasCabecera ? res.fechasCabecera.length : 10;
            if (res.medicamentos) {
                res.medicamentos.forEach(m => {
                    if (m.dias && m.dias.length > maxDiasGuardados) maxDiasGuardados = m.dias.length;
                });
            }
            window.asegurarCantidadColumnasDia(maxDiasGuardados);

            const inputsFecha = document.querySelectorAll(".header-fecha");
            if (res.fechasCabecera) {
                res.fechasCabecera.forEach((fec, idx) => {
                    if (inputsFecha[idx]) inputsFecha[idx].value = fec;
                });
            }

            const totalCols = window.obtenerTotalColumnasDia();
            const filas = document.querySelectorAll("#grillaFila tr");
            if (res.medicamentos) {
                res.medicamentos.forEach((med, idx) => {
                    if (filas[idx]) {
                        const inputs = filas[idx].querySelectorAll("input");
                        inputs[0].value = med.farmaco || "";
                        inputs[1].value = med.via || "";
                        inputs[2].value = med.dosis || "";
                        inputs[3].value = med.posologia || "";

                        for (let d = 0; d < totalCols; d++) {
                            if (inputs[5 + d] && med.dias && med.dias[d] !== undefined) {
                                inputs[5 + d].value = med.dias[d];
                                window.syncCheckUI(inputs[5 + d]);
                            }
                        }
                    }
                });
            }

            const sidebarSaldos = document.getElementById("sidebar-saldos-content");
            if (sidebarSaldos) {
                sidebarSaldos.innerHTML = `<div style="padding: 20px; text-align: center; color: #ff9800; font-size: 14px; font-weight: bold;"><span class="material-icons-round" style="font-size: 42px; display:block; margin-bottom: 10px;">history</span>MODO HISTÓRICO ACTIVO<br><span style="font-size:12px; font-weight:normal; color:var(--text-muted); display:block; margin-top:10px;">El autoguardado y los cálculos están deshabilitados por seguridad clínica.</span></div>`;
            }

            const status = document.getElementById("statusGuardado");
            if (status) status.innerHTML = `<span class="material-icons-round" style="font-size: 18px; color: #ff9800;">history</span> <span style="color: #ff9800;">Archivo de Solo Lectura</span>`;

            window.mostrarToastFarmacia("Se ha cargado el perfil archivado del paciente.", "Cápsula del Tiempo");
        } else {
            alert("❌ No se encontró ningún egreso registrado con ese N° de Ficha o RUT.");
        }
    } catch (err) {
        if (btn) { btn.innerText = textoOriginal; btn.disabled = false; }
        alert("❌ Error de conexión con Firestore: " + err.message);
    }
};

// ============================================================================
// 17. MODAL BUSCADOR UNIVERSAL Y CENSO HOSPITALARIO (FIRESTORE)
// ============================================================================
window.pacientesCensoData = [];

window.abrirModalCenso = async function () {
    const modal = document.getElementById("modal-censo");
    if (modal) {
        modal.style.display = "flex";
        setTimeout(() => modal.classList.add("show"), 10);

        document.getElementById("censo-resumen-grid").innerHTML = "";
        document.getElementById("lista-censo-pacientes").innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 12px; margin-top: 30px;"><span class="material-icons-round" style="font-size: 32px; display: block; margin-bottom: 10px; color: var(--accent-green);">radar</span>Escaneando servicios del hospital en tiempo real...</div>`;
        document.getElementById("input-buscar-censo").value = "";

        try {
            // Escanea toda la colección de camas activas en la nube
            const snapCamas = await getDocs(collection(window.db, "camas_activas"));
            window.pacientesCensoData = [];
            const conteoPorServicio = {};

            snapCamas.forEach(docSnap => {
                const d = docSnap.data();
                if (d && d.nombre && d.nombre.trim() !== "" && d.servicio) {
                    d.rut = d.rut_Vault ? window.descifrarDatoSensible(d.rut_Vault) : (d.rut || "");
                    window.pacientesCensoData.push(d);
                    const srv = d.servicio.toUpperCase();
                    conteoPorServicio[srv] = (conteoPorServicio[srv] || 0) + 1;
                }
            });

            let htmlResumen = "";
            const serviciosRadar = ["MEDICINA", "CIRUGIA", "UCI", "UTI", "UCM", "UCE", "MATERNIDAD", "PEDIATRIA", "PENSIONADO"];

            serviciosRadar.forEach(srv => {
                const ocupadas = conteoPorServicio[srv] || 0;
                htmlResumen += `<div class="censo-card" style="cursor: pointer;" onclick="window.filtrarPorServicio('${srv}', this)">
                                  <div class="censo-card-title">${srv}</div>
                                  <div class="censo-card-data">${ocupadas} <span>pacientes</span></div>
                                </div>`;
            });

            document.getElementById("censo-resumen-grid").innerHTML = htmlResumen;
            window.filtrarListaCenso();

        } catch (err) {
            console.error("Error en el radar de camas:", err);
            document.getElementById("lista-censo-pacientes").innerHTML = `<div style="text-align:center; padding:10px; color:var(--accent-red); font-size:12px;">Error al escanear el hospital.</div>`;
        }
    }
};

window.cerrarModalCenso = function () {
    const modal = document.getElementById("modal-censo");
    if (modal) { modal.classList.remove("show"); setTimeout(() => modal.style.display = "none", 400); }
};

window.filtrarPorServicio = function (servicio, elemento) {
    const inputBuscar = document.getElementById("input-buscar-censo");

    // Si vuelve a hacer clic en el mismo, deselecciona
    if (inputBuscar.value === servicio) {
        inputBuscar.value = "";
        document.querySelectorAll('.censo-card').forEach(c => {
            c.style.background = ""; c.style.borderColor = "";
        });
    } else {
        inputBuscar.value = servicio;
        document.querySelectorAll('.censo-card').forEach(c => {
            c.style.background = ""; c.style.borderColor = "";
        });
        elemento.style.background = "rgba(0, 230, 118, 0.1)";
        elemento.style.borderColor = "var(--accent-green)";
    }
    window.filtrarListaCenso();
};

window.filtrarListaCenso = function () {
    const textoIngresado = document.getElementById("input-buscar-censo").value.trim();
    const terminoUpper = textoIngresado.toUpperCase();
    const terminoLower = window.quitarTildes(textoIngresado.toLowerCase());
    const listaUI = document.getElementById("lista-censo-pacientes");

    let filtrados = window.pacientesCensoData;

    if (textoIngresado) {
        filtrados = window.pacientesCensoData.filter(p => {
            const servLimpio = (p.servicio || "").trim().toUpperCase();
            const servLower = window.quitarTildes((p.servicio || "").trim().toLowerCase());
            const nombreLimpio = window.quitarTildes((p.nombre || "").toLowerCase());
            const rutLimpio = window.quitarTildes((p.rut || "").toLowerCase());
            const camaLimpia = window.quitarTildes((p.cama || "").toLowerCase());

            const esBusquedaPorServicioExacto = [
                "CIRUGIA", "MATERNIDAD", "MEDICINA", "PEDIATRIA", "PENSIONADO",
                "UCE", "UCI", "UCM", "UTI"
            ].includes(terminoUpper);

            if (esBusquedaPorServicioExacto) {
                return servLimpio === terminoUpper;
            } else {
                const fichaLimpia = window.quitarTildes((p.ficha || "").toLowerCase());
                return nombreLimpio.includes(terminoLower) ||
                    fichaLimpia.includes(terminoLower) ||
                    rutLimpio.includes(terminoLower) ||
                    camaLimpia.includes(terminoLower) ||
                    servLower.includes(terminoLower);
            }
        });
    }

    let html = "";
    if (filtrados.length === 0) {
        html = `<div style="text-align:center; padding:10px; color:var(--text-muted); font-size:12px;">No se encontraron pacientes activos con esos datos.</div>`;
    } else {
        filtrados.forEach(p => {
            html += `<div class="lista-historica-item" style="border-left: 4px solid var(--accent-green);" onclick="window.irAPacienteCenso('${p.servicio}', '${p.cama}')">
                        <div>
                            <strong style="display:block; color:var(--text-main); font-size:14px; text-transform:uppercase;">${p.nombre}</strong>
                            <span style="font-size:12px; color:var(--text-muted); font-weight: bold;">${p.servicio} | ${p.cama}</span>
                            <span style="font-size:11px; color:var(--text-muted); display: block;">RUT: ${p.rut}</span>
                        </div>
                        <button class="btn-validar" style="padding: 6px 12px; font-size: 10px; background: rgba(0, 230, 118, 0.2); color: var(--accent-green); box-shadow: none;">IR A CAMA <span class="material-icons-round" style="font-size: 14px; vertical-align: middle;">arrow_forward</span></button>
                     </div>`;
        });
    }
    listaUI.innerHTML = html;
};

// TELETRANSPORTADOR DESDE EL BUSCADOR A LA CAMA
window.irAPacienteCenso = function (servicioSeleccionado, camaSeleccionada) {
    window.cerrarModalCenso();

    // Configuramos el select oculto para burlar la pantalla de inicio
    const selectInicio = document.getElementById("loginServicioSelect");
    if (selectInicio) {
        let existe = Array.from(selectInicio.options).some(opt => opt.value === servicioSeleccionado);
        if (!existe) selectInicio.appendChild(new Option(servicioSeleccionado, servicioSeleccionado));
        selectInicio.value = servicioSeleccionado;
    }

    window.comenzarTurnoWeb();

    // Tras la animación de entrada, fijamos la cama y descargamos los datos
    setTimeout(() => {
        const selectCama = document.getElementById("cama");
        if (selectCama) {
            let existe = Array.from(selectCama.options).some(opt => opt.value === camaSeleccionada);
            if (!existe) selectCama.appendChild(new Option(camaSeleccionada, camaSeleccionada));
            selectCama.value = camaSeleccionada;
            window.cargarTratamientoPacienteCama();
        }
    }, 500);
};

// ============================================================================
// 18. SISTEMA DE VISACIÓN FARMACOTERAPÉUTICA EN TIEMPO REAL (TENS <-> QF)
// ============================================================================
window.unsubscribeVisacionSnapshot = null;
window.solicitudesVisacionCache = [];
window.idsSolicitudesConocidasQF = new Set();
window.cargaInicialSnapshotCompleta = false;

window.enviarSolicitudVisacionQF = async function (firma) {
    try {
        const dataPend = window.medicamentosPendientes[firma];
        if (!dataPend) return;

        const servicio = (document.getElementById("servicio")?.value || "").trim().toUpperCase();
        const cama = (document.getElementById("cama")?.value || "").trim();
        if (!servicio || !cama) return;

        const idCamaDoc = `${servicio.toLowerCase()}_${cama.toLowerCase()}`.replace(/\s+/g, '_');
        const rowId = String(dataPend.rowId);
        const filaUI = document.querySelector(`#grillaFila tr[data-row="${rowId}"]`);
        const inputs = filaUI ? filaUI.querySelectorAll("input") : [];

        const medTexto = inputs[0] ? inputs[0].value.trim() : dataPend.medicamento;
        const viaTexto = inputs[1] ? inputs[1].value.trim() : "";
        const dosisTexto = inputs[2] ? inputs[2].value.trim() : "";
        const posoTexto = inputs[3] ? inputs[3].value.trim() : "";

        const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
        const idSolicitud = `${idCamaDoc}_fila_${rowId}_${window.quitarTildes(medTexto.toLowerCase()).replace(/[^a-z0-9]/g, '_')}`;

        const solicitudObj = {
            idSolicitud,
            idCamaDoc,
            servicio,
            cama,
            paciente: (document.getElementById("paciente")?.value || "PACIENTE SIN NOMBRE").trim().toUpperCase(),
            fichaPaciente: (document.getElementById("ficha")?.value || "").trim(),
            rutPaciente_Vault: window.cifrarDatoSensible((document.getElementById("rut")?.value || "").trim()),
            diagnostico: (document.getElementById("diagnostico")?.value || "Sin diagnóstico registrado").trim(),
            rowId,
            firmaOriginal: firma,
            medicamento: medTexto,
            via: viaTexto,
            dosis: dosisTexto,
            posologia: posoTexto,
            tipoRestriccion: dataPend.tipo || "ESTANDAR",
            especialidadRequerida: dataPend.especialidad || "Especialista",
            medicosSugeridos: dataPend.medicos || [],
            solicitadoPorNombre: usuario.nombre || "TENS Farmacia",
            solicitadoPorRut: usuario.rut || "",
            estado: "PENDIENTE",
            resueltoPorQF: "",
            medicoAutorizador: "",
            diasOC: 0,
            observacionQF: "",
            notificadoAlTens: false,
            timestamp: Date.now()
        };

        await setDoc(doc(window.db, "solicitudes_qf", idSolicitud), solicitudObj);
        window.mostrarToastFarmacia(
            `Solicitud enviada en vivo al Químico Farmacéutico (${servicio} - ${cama}).`,
            "📤 Enviado a Visación QF"
        );
    } catch (err) {
        console.error("Error enviando solicitud a QF:", err);
    }
};

// Motor de Audio Clínico Persistente (Desbloquea Autoplay en Safari y Chrome macOS)
window.audioCtxClinico = null;

window.obtenerAudioContextActivo = function () {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!window.audioCtxClinico) {
        window.audioCtxClinico = new AudioCtx();
    }
    if (window.audioCtxClinico.state === "suspended") {
        window.audioCtxClinico.resume();
    }
    return window.audioCtxClinico;
};

// Desbloquear el canal de audio del navegador apenas el usuario haga su primer clic o presione una tecla
["click", "keydown", "touchstart"].forEach(evento => {
    document.addEventListener(evento, function desbloquearAudio() {
        const ctx = window.obtenerAudioContextActivo();
        if (ctx && ctx.state === "running") {
            document.removeEventListener(evento, desbloquearAudio);
        }
    }, { once: false, passive: true });
});

window.reproducirSonidoClinico = async function (tipo = "NUEVA_SOLICITUD") {
    try {
        const ctx = window.obtenerAudioContextActivo();
        if (!ctx) return;
        if (ctx.state === "suspended") {
            await ctx.resume();
        }

        const tocarNota = (frecuencia, inicioSeg, duracionSeg, tipoOnda = "triangle", volumen = 0.42) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = tipoOnda;
            osc.frequency.setValueAtTime(frecuencia, ctx.currentTime + inicioSeg);

            gain.gain.setValueAtTime(0.001, ctx.currentTime + inicioSeg);
            gain.gain.linearRampToValueAtTime(volumen, ctx.currentTime + inicioSeg + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + inicioSeg + duracionSeg);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + inicioSeg);
            osc.stop(ctx.currentTime + inicioSeg + duracionSeg);
        };

        if (tipo === "NUEVA_SOLICITUD") {
            // Doble chime clínico brillante (Mi5 -> Si5) para alertar al QF
            tocarNota(659.25, 0, 0.22, "triangle", 0.45);
            tocarNota(987.77, 0.16, 0.45, "triangle", 0.45);
        } else if (tipo === "APROBADO") {
            // Tríada ascendente (Do5 -> Mi5 -> Sol5) para confirmar aprobación al TENS
            tocarNota(523.25, 0, 0.15, "triangle", 0.40);
            tocarNota(659.25, 0.12, 0.15, "triangle", 0.40);
            tocarNota(783.99, 0.24, 0.40, "triangle", 0.45);
        } else if (tipo === "RECHAZADO") {
            // Doble pulso grave de alerta clínica (La4 -> Mi4)
            tocarNota(440.00, 0, 0.20, "sawtooth", 0.30);
            tocarNota(329.63, 0.22, 0.38, "sawtooth", 0.30);
        }
    } catch (e) {
        console.warn("No se pudo reproducir el sonido clínico:", e);
    }
};

window.iniciarRadarVisacionTiempoReal = function () {
    if (window.unsubscribeVisacionSnapshot) {
        window.unsubscribeVisacionSnapshot();
    }

    const colRef = collection(window.db, "solicitudes_qf");
    window.cargaInicialSnapshotCompleta = false;

    window.unsubscribeVisacionSnapshot = onSnapshot(colRef, (snapshot) => {
        const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
        if (!usuario || !usuario.rol) return;

        const esQF = usuario.rol === "Químico Farmacéutico";
        const misServiciosQF = (usuario.serviciosAsignados || window.LISTA_SERVICIOS_BASE).map(s => s.toUpperCase());

        const listaActual = [];
        snapshot.forEach(docSnap => listaActual.push(docSnap.data()));
        listaActual.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        window.solicitudesVisacionCache = listaActual;

        // Evaluar cambios en tiempo real (Toasts, Sonido Clínico y actualización automática de celdas)
        snapshot.docChanges().forEach(change => {
            const sol = change.doc.data();
            const firmaTiempo = `${sol.idSolicitud}_${sol.timestamp}`;

            // 1. LADO QUÍMICO FARMACÉUTICO: Detectar solicitud pendiente (nueva o reenviada) en sus servicios
            if (esQF && sol.estado === "PENDIENTE" && misServiciosQF.includes((sol.servicio || "").toUpperCase())) {
                if (window.cargaInicialSnapshotCompleta && (change.type === "added" || change.type === "modified") && !window.idsSolicitudesConocidasQF.has(firmaTiempo)) {
                    window.reproducirSonidoClinico("NUEVA_SOLICITUD");
                    window.mostrarToastFarmacia(
                        `<b>${sol.medicamento.toUpperCase()}</b> (${sol.dosis} ${sol.posologia})<br>${sol.servicio} - ${sol.cama} · Paciente: ${sol.paciente}<br><small>Solicitado por: ${sol.solicitadoPorNombre}</small>`,
                        "🔔 NUEVA SOLICITUD DE VISACIÓN"
                    );
                }
                window.idsSolicitudesConocidasQF.add(firmaTiempo);
            }

            // 2. LADO TENS / SOLICITANTE: Detectar cuando el QF resuelve (ACEPTADO / RECHAZADO)
            if (change.type === "modified") {
                const esMiSolicitud = (sol.solicitadoPorRut && sol.solicitadoPorRut === usuario.rut) || (sol.solicitadoPorNombre === usuario.nombre);
                const camaActualAbierta = `${(document.getElementById("servicio")?.value || "").toLowerCase()}_${(document.getElementById("cama")?.value || "").toLowerCase()}`.replace(/\s+/g, '_');
                const tengoEsaCamaAbierta = camaActualAbierta === sol.idCamaDoc;

                if ((esMiSolicitud || tengoEsaCamaAbierta) && !sol.notificadoAlTens && (sol.estado === "ACEPTADO" || sol.estado === "RECHAZADO")) {
                    if (sol.estado === "ACEPTADO") {
                        window.reproducirSonidoClinico("APROBADO");
                        window.mostrarToastFarmacia(
                            `✅ <b>${sol.medicamento.toUpperCase()}</b> fue <b>APROBADO</b> por QF ${sol.resueltoPorQF}<br>${sol.servicio} - ${sol.cama} (${sol.paciente})<br>${sol.observacionQF ? `Nota: ${sol.observacionQF}` : `Autoriza: ${sol.medicoAutorizador}`}`,
                            "VISACIÓN APROBADA POR QF"
                        );
                    } else if (sol.estado === "RECHAZADO") {
                        window.reproducirSonidoClinico("RECHAZADO");
                        window.mostrarToastFarmacia(
                            `❌ <b>${sol.medicamento.toUpperCase()}</b> fue <b>RECHAZADO</b> por QF ${sol.resueltoPorQF}<br>${sol.servicio} - ${sol.cama} (${sol.paciente})<br>Motivo: <b>${sol.observacionQF || "Sin autorización"}</b>`,
                            "VISACIÓN RECHAZADA POR QF"
                        );
                    }

                    // Marcar como notificado en Firestore
                    updateDoc(doc(window.db, "solicitudes_qf", sol.idSolicitud), { notificadoAlTens: true }).catch(() => { });
                }

                // Si el paciente está abierto en este momento en pantalla, aplicar el cambio en vivo sin recargar
                if (tengoEsaCamaAbierta && (sol.estado === "ACEPTADO" || sol.estado === "RECHAZADO")) {
                    window.aplicarResolucionQFEnCamaAbierta(sol);
                }
            }
        });

        window.cargaInicialSnapshotCompleta = true;
        window.actualizarBadgeCampanaVisacion();

        const modalVis = document.getElementById("modal-visacion-qf");
        if (modalVis && modalVis.classList.contains("show")) {
            window.renderizarBandejaVisacion();
        }
    });
};

window.aplicarResolucionQFEnCamaAbierta = function (sol) {
    const firma = sol.firmaOriginal || `${sol.rowId}|${sol.medicamento.toLowerCase()}`;
    const filaUI = document.querySelector(`#grillaFila tr[data-row="${sol.rowId}"]`);

    if (!window.medicamentosPendientes[firma]) {
        window.medicamentosPendientes[firma] = {
            rowId: sol.rowId,
            medicamento: sol.medicamento.toLowerCase(),
            especialidad: sol.especialidadRequerida,
            medicos: sol.medicosSugeridos || [],
            tipo: sol.tipoRestriccion || "ESTANDAR"
        };
    }

    window.medicamentosPendientes[firma].estado = sol.estado;
    window.medicamentosPendientes[firma].medicoAutorizador = sol.medicoAutorizador || "";
    window.medicamentosPendientes[firma].observacionQF = sol.observacionQF || "";
    if (sol.diasOC > 0) window.medicamentosPendientes[firma].diasOC = sol.diasOC;

    let idCamaFallback = sol.idCamaDoc;
    let rutAct = document.getElementById("rut")?.value.trim() || idCamaFallback;
    localStorage.setItem("pendientes_" + rutAct, JSON.stringify(window.medicamentosPendientes));
    localStorage.setItem("pendientes_" + idCamaFallback, JSON.stringify(window.medicamentosPendientes));

    if (filaUI) {
        const inputs = filaUI.querySelectorAll("input");
        if (sol.estado === "ACEPTADO") {
            if (sol.tipoRestriccion === "ORDEN_COMPRA" && sol.diasOC > 0) {
                inputs[3].value = inputs[3].value.replace(/\s*\[OC:\s*\d+\]/ig, "") + ` [OC:${sol.diasOC}]`;
            }
            inputs[4].classList.remove("alerta-interaccion", "alerta-sobredosis");
            inputs[4].value = "✅ AUTORIZADO";
            inputs[4].style.color = "var(--accent-green)";
            // Recalcular automáticamente las unidades a despachar hoy
            inputs[3].dispatchEvent(new Event("change", { bubbles: true }));
        } else if (sol.estado === "RECHAZADO") {
            inputs[4].classList.remove("alerta-interaccion");
            inputs[4].classList.add("alerta-sobredosis");
            inputs[4].value = "❌ RECHAZADO QF";
            inputs[4].style.color = "var(--accent-red)";
            // Bloquear la celda del día activo con S/I para prevenir dispensación errónea
            let colActiva = 0;
            const headersF = document.querySelectorAll(".header-fecha");
            const totalCols = window.obtenerTotalColumnasDia();
            for (let i = 0; i < totalCols; i++) { if (headersF[i].value.trim() !== "") colActiva = i; }
            if (inputs[5 + colActiva]) {
                inputs[5 + colActiva].value = "S/I";
                window.syncCheckUI(inputs[5 + colActiva]);
            }
            window.programarAutoguardado();
        }
    }
    window.actualizarSidebarPendientes();
};

window.notificacionesVistasSet = new Set(JSON.parse(sessionStorage.getItem("FarmaPerfil_NotifVistas") || "[]"));

window.marcarNotificacionesComoVistas = function () {
    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const esQF = usuario.rol === "Químico Farmacéutico";
    const misServiciosQF = (usuario.serviciosAsignados || window.LISTA_SERVICIOS_BASE).map(s => s.toUpperCase());

    window.solicitudesVisacionCache.forEach(s => {
        const claveVista = `${s.idSolicitud}_${s.estado}_${s.timestampResolucion || s.timestamp}`;
        if (esQF) {
            if (misServiciosQF.includes((s.servicio || "").toUpperCase())) {
                window.notificacionesVistasSet.add(claveVista);
            }
        } else {
            window.notificacionesVistasSet.add(claveVista);
        }
    });
    sessionStorage.setItem("FarmaPerfil_NotifVistas", JSON.stringify(Array.from(window.notificacionesVistasSet)));
    window.actualizarBadgeCampanaVisacion();
};

// Retira automáticamente la solicitud de Firebase cuando el TENS la autoriza directo en el perfil o borra la fila
window.limpiarSolicitudVisacionPorResolucionLocal = async function (rowId, nombreMedicamento = "") {
    try {
        const servicio = (document.getElementById("servicio")?.value || "").trim().toLowerCase();
        const cama = (document.getElementById("cama")?.value || "").trim().toLowerCase();
        if (!servicio || !cama) return;

        const idCamaDoc = `${servicio}_${cama}`.replace(/\s+/g, '_');
        const medNorm = window.quitarTildes((nombreMedicamento || "").toLowerCase().trim());

        const coincidencias = (window.solicitudesVisacionCache || []).filter(s => {
            if (s.idCamaDoc !== idCamaDoc) return false;
            if (String(s.rowId) === String(rowId)) return true;
            if (medNorm && window.quitarTildes((s.medicamento || "").toLowerCase().trim()) === medNorm) return true;
            return false;
        });

        for (const sol of coincidencias) {
            await deleteDoc(doc(window.db, "solicitudes_qf", sol.idSolicitud));
        }
    } catch (e) {
        console.warn("Error limpiando solicitud resuelta localmente:", e);
    }
};

window.actualizarBadgeCampanaVisacion = function () {
    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const badge = document.getElementById("badgeCampanaVisacion");
    const btnCampana = document.getElementById("btnCampanaVisacion");
    if (!badge || !btnCampana || !usuario.rol) return;

    const esQF = usuario.rol === "Químico Farmacéutico";
    const misServiciosQF = (usuario.serviciosAsignados || window.LISTA_SERVICIOS_BASE).map(s => s.toUpperCase());

    let conteoNoVistas = 0;
    if (esQF) {
        // Para el QF: cuenta solicitudes PENDIENTES de sus servicios que aún no haya visto al abrir la campana
        conteoNoVistas = window.solicitudesVisacionCache.filter(s => {
            const claveVista = `${s.idSolicitud}_${s.estado}_${s.timestampResolucion || s.timestamp}`;
            return s.estado === "PENDIENTE" &&
                misServiciosQF.includes((s.servicio || "").toUpperCase()) &&
                !window.notificacionesVistasSet.has(claveVista);
        }).length;
    } else {
        // Para el TENS: cuenta notificaciones nuevas o resueltas que aún no haya abierto en la campana
        const srvActual = (document.getElementById("servicio")?.value || "").toUpperCase();
        conteoNoVistas = window.solicitudesVisacionCache.filter(s => {
            const claveVista = `${s.idSolicitud}_${s.estado}_${s.timestampResolucion || s.timestamp}`;
            const esMia = s.solicitadoPorRut === usuario.rut || s.solicitadoPorNombre === usuario.nombre || (s.servicio || "").toUpperCase() === srvActual;
            return esMia && !window.notificacionesVistasSet.has(claveVista);
        }).length;
    }

    if (conteoNoVistas > 0) {
        badge.style.display = "inline-block";
        badge.innerText = conteoNoVistas;
        btnCampana.classList.add("campana-activa");
    } else {
        badge.style.display = "none";
        btnCampana.classList.remove("campana-activa");
    }
};

window.abrirModalBandejaVisacion = function () {
    const modal = document.getElementById("modal-visacion-qf");
    if (!modal) return;
    // Al abrir la campana, apagar inmediatamente la burbuja de notificaciones leídas
    window.marcarNotificacionesComoVistas();
    window.renderizarBandejaVisacion();
    modal.style.display = "flex";
    setTimeout(() => modal.classList.add("show"), 15);
};

window.cerrarModalBandejaVisacion = function () {
    const modal = document.getElementById("modal-visacion-qf");
    if (!modal) return;
    window.marcarNotificacionesComoVistas();
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 250);
};

window.renderizarBandejaVisacion = function () {
    const contenedor = document.getElementById("contenedor-items-visacion");
    const subtitulo = document.getElementById("subtitulo-modal-visacion");
    if (!contenedor) return;

    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const esQF = usuario.rol === "Químico Farmacéutico";
    const misServiciosQF = (usuario.serviciosAsignados || window.LISTA_SERVICIOS_BASE).map(s => s.toUpperCase());

    let listaFiltrada = [];
    if (esQF) {
        listaFiltrada = window.solicitudesVisacionCache.filter(s => misServiciosQF.includes((s.servicio || "").toUpperCase()));
    } else {
        const srvActual = (document.getElementById("servicio")?.value || "").toUpperCase();
        listaFiltrada = window.solicitudesVisacionCache.filter(
            s => s.solicitadoPorRut === usuario.rut || s.solicitadoPorNombre === usuario.nombre || (s.servicio || "").toUpperCase() === srvActual
        );
    }

    if (subtitulo) {
        const btnLimpiarTodas = listaFiltrada.length > 0
            ? `<button type="button" onclick="window.archivarTodasVisacionesVisibles()" style="margin-left: 10px; background: rgba(255,82,82,0.15); color: var(--accent-red); border: 1px solid rgba(255,82,82,0.4); padding: 3px 10px; border-radius: 6px; font-size: 10.5px; font-weight: 800; cursor: pointer;">🗑️ Archivar Todas</button>`
            : "";

        subtitulo.innerHTML = esQF
            ? `Modo <b>Químico Farmacéutico</b> · Servicios hoy: <span style="color:var(--accent-blue); font-weight:800;">${misServiciosQF.join(", ")}</span> ${btnLimpiarTodas}`
            : `Modo <b>${usuario.rol || "Clínico"}</b> · Estado en tiempo real de medicamentos enviados a visación por QF. ${btnLimpiarTodas}`;
    }

    if (listaFiltrada.length === 0) {
        contenedor.innerHTML = `
            <div style="text-align: center; padding: 40px 20px; color: var(--text-muted); font-size: 13px;">
                <span class="material-icons-round" style="font-size: 44px; display: block; margin-bottom: 10px; opacity: 0.4;">mark_email_read</span>
                No hay solicitudes de visación pendientes en este momento.
            </div>`;
        return;
    }

    contenedor.innerHTML = listaFiltrada.map(sol => {
        const esPendiente = sol.estado === "PENDIENTE";
        const esAprobado = sol.estado === "ACEPTADO";
        const claseEstado = esAprobado ? "visacion-aprobada" : (sol.estado === "RECHAZADO" ? "visacion-rechazada" : "");
        const colorBadge = esAprobado ? "var(--accent-green)" : (sol.estado === "RECHAZADO" ? "var(--accent-red)" : "#ff9800");
        const textoBadge = esAprobado ? "AUTORIZADO" : (sol.estado === "RECHAZADO" ? "RECHAZADO" : "PENDIENTE QF");

        const haceMin = Math.max(1, Math.floor((Date.now() - (sol.timestamp || Date.now())) / 60000));
        const tiempoTexto = haceMin < 60 ? `Hace ${haceMin} min` : `Hace ${Math.floor(haceMin / 60)} hrs`;

        let controlesQF = "";
        if (esQF && esPendiente) {
            const esOC = sol.tipoRestriccion === "ORDEN_COMPRA";
            const opcionesMedicos = (sol.medicosSugeridos && sol.medicosSugeridos.length > 0)
                ? sol.medicosSugeridos
                : (window.medicosData || []).map(m => m.nombre);
            const datalistId = `dl_qf_${sol.idSolicitud}`;

            controlesQF = `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; padding-top: 10px; border-top: 1px dashed var(--glass-border);">
                    ${esOC ? `
                        <input type="number" id="inp_oc_${sol.idSolicitud}" class="input-nuevo-concil" placeholder="Días autorizados OC (Ej: 15)" min="1">
                    ` : `
                        <input type="text" id="inp_med_${sol.idSolicitud}" list="${datalistId}" class="input-nuevo-concil" placeholder="🔍 Seleccione o escriba médico que autoriza..." autocomplete="off">
                        <datalist id="${datalistId}">
                            ${opcionesMedicos.map(m => `<option value="${m}">`).join("")}
                        </datalist>
                    `}
                    <input type="text" id="inp_obs_${sol.idSolicitud}" class="input-nuevo-concil" placeholder="Observación o motivo (opcional)...">
                </div>
                <div style="display: flex; gap: 8px; margin-top: 6px;">
                    <button type="button" onclick="window.resolverSolicitudQF('${sol.idSolicitud}', 'ACEPTADO')" style="flex: 1.2; background: var(--accent-green); color: #000; border: none; padding: 8px 12px; border-radius: 8px; font-weight: 900; font-size: 11.5px; cursor: pointer;">
                        ✅ AUTORIZAR TRATAMIENTO
                    </button>
                    <button type="button" onclick="window.resolverSolicitudQF('${sol.idSolicitud}', 'RECHAZADO')" style="flex: 1; background: rgba(255,82,82,0.2); color: #ff5252; border: 1px solid #ff5252; padding: 8px 12px; border-radius: 8px; font-weight: 900; font-size: 11.5px; cursor: pointer;">
                        ❌ RECHAZAR
                    </button>
                    <button type="button" onclick="window.irAPacienteDesdeVisacion('${sol.servicio}', '${sol.cama}')" style="background: rgba(64,196,255,0.15); color: var(--accent-blue); border: 1px solid var(--accent-blue); padding: 8px 12px; border-radius: 8px; font-weight: 800; font-size: 11px; cursor: pointer;">
                        VER PERFIL
                    </button>
                    <button type="button" onclick="window.archivarSolicitudVisacion('${sol.idSolicitud}')" style="background: rgba(255,255,255,0.08); color: var(--text-muted); border: 1px solid var(--glass-border); padding: 8px 10px; border-radius: 8px; font-weight: 800; font-size: 11px; cursor: pointer;" title="Archivar y quitar de la bandeja">
                        ARCHIVAR
                    </button>
                </div>
            `;
        } else {
            controlesQF = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px; font-size: 11.5px; color: var(--text-muted);">
                    <span>
                        ${esPendiente
                    ? `⏳ Esperando revisión del Químico Farmacéutico (o puedes resolverlo directo en cama)...`
                    : `Resuelto por QF <b>${sol.resueltoPorQF}</b> ${sol.medicoAutorizador ? `· Autoriza: <b>${sol.medicoAutorizador}</b>` : ""} ${sol.observacionQF ? `· Nota: <b>${sol.observacionQF}</b>` : ""}`
                }
                    </span>
                    <div style="display: flex; gap: 6px;">
                        <button type="button" onclick="window.irAPacienteDesdeVisacion('${sol.servicio}', '${sol.cama}')" style="background: rgba(64,196,255,0.15); color: var(--accent-blue); border: 1px solid var(--accent-blue); padding: 5px 10px; border-radius: 6px; font-weight: 800; font-size: 10.5px; cursor: pointer;">
                            IR A CAMA
                        </button>
                        <button type="button" onclick="window.archivarSolicitudVisacion('${sol.idSolicitud}')" style="background: rgba(255, 82, 82, 0.14); color: var(--accent-red); border: 1px solid rgba(255, 82, 82, 0.4); padding: 5px 10px; border-radius: 6px; font-weight: 800; font-size: 10.5px; cursor: pointer;" title="Retirar de mi bandeja y de la del QF">
                            ${esPendiente ? "RETIRAR / ARCHIVAR" : "ARCHIVAR"}
                        </button>
                    </div>
                </div>
            `;
        }

        return `
            <div class="tarjeta-visacion ${claseEstado}">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <span style="font-size: 15px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">${sol.medicamento}</span>
                        <span style="font-size: 12px; color: var(--accent-blue); font-weight: 800; margin-left: 8px;">${[sol.via, sol.dosis, sol.posologia].filter(Boolean).join(" · ")}</span>
                        <div style="font-size: 12px; color: var(--text-main); margin-top: 4px;">
                            <b>${sol.servicio} - ${sol.cama}</b> · Paciente: <b>${sol.paciente}</b> (Ficha: ${sol.fichaPaciente || "S/F"} · RUT: ${sol.rutPaciente_Vault ? window.descifrarDatoSensible(sol.rutPaciente_Vault) : (sol.rutPaciente || "S/R")})
                        </div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                            Diagnóstico: ${sol.diagnostico} · Protocolo: <b style="color:#ff9800;">${sol.especialidadRequerida}</b>
                        </div>
                    </div>
                    <div style="text-align: right;">
                        <span class="badge" style="background: ${colorBadge}; color: #000; font-weight: 900; font-size: 10px;">${textoBadge}</span>
                        <div style="font-size: 10px; color: var(--text-muted); margin-top: 5px;">${tiempoTexto} · Por: ${sol.solicitadoPorNombre}</div>
                    </div>
                </div>
                ${controlesQF}
            </div>
        `;
    }).join("");
};

window.resolverSolicitudQF = async function (idSolicitud, nuevoEstado) {
    const sol = window.solicitudesVisacionCache.find(s => s.idSolicitud === idSolicitud);
    if (!sol) return;

    const usuarioQF = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const inpMed = document.getElementById(`inp_med_${idSolicitud}`);
    const inpOC = document.getElementById(`inp_oc_${idSolicitud}`);
    const inpObs = document.getElementById(`inp_obs_${idSolicitud}`);

    const medicoAutorizador = inpMed ? inpMed.value.trim().toUpperCase() : "";
    const diasOC = inpOC ? parseInt(inpOC.value) || 0 : 0;
    const observacionQF = inpObs ? inpObs.value.trim() : "";

    if (nuevoEstado === "ACEPTADO") {
        if (sol.tipoRestriccion === "ORDEN_COMPRA" && diasOC <= 0) {
            alert("⚠️ Ingrese la cantidad de días autorizados para la Orden de Compra.");
            return;
        }
        if (sol.tipoRestriccion !== "ORDEN_COMPRA" && !medicoAutorizador) {
            alert("⚠️ Indique el médico o equipo especialista que respalda la autorización.");
            return;
        }
    } else if (nuevoEstado === "RECHAZADO" && !observacionQF) {
        alert("⚠️ Escriba un breve motivo de rechazo en el campo de observación para informar al TENS.");
        if (inpObs) inpObs.focus();
        return;
    }

    try {
        await updateDoc(doc(window.db, "solicitudes_qf", idSolicitud), {
            estado: nuevoEstado,
            resueltoPorQF: usuarioQF.nombre || "Químico Farmacéutico",
            medicoAutorizador,
            diasOC,
            observacionQF,
            notificadoAlTens: false,
            timestampResolucion: Date.now()
        });

        const refCama = doc(window.db, "camas_activas", sol.idCamaDoc);
        const snapCama = await getDoc(refCama);
        if (snapCama.exists()) {
            const datosCama = snapCama.data();
            const medsPend = datosCama.medicamentosPendientes || {};
            const firma = sol.firmaOriginal || `${sol.rowId}|${sol.medicamento.toLowerCase()}`;

            medsPend[firma] = {
                estado: nuevoEstado,
                rowId: sol.rowId,
                medicamento: sol.medicamento.toLowerCase(),
                especialidad: sol.especialidadRequerida,
                medicos: sol.medicosSugeridos || [],
                tipo: sol.tipoRestriccion || "ESTANDAR",
                diasOC: diasOC || 0,
                medicoAutorizador: medicoAutorizador,
                observacionQF: observacionQF
            };
            datosCama.medicamentosPendientes = medsPend;

            if (datosCama.medicamentos && datosCama.medicamentos[sol.rowId]) {
                let colActiva = 0;
                if (datosCama.fechasCabecera) {
                    datosCama.fechasCabecera.forEach((f, idx) => { if (f && f.trim() !== "") colActiva = idx; });
                }
                if (nuevoEstado === "ACEPTADO") {
                    const m = datosCama.medicamentos[sol.rowId];
                    if (sol.tipoRestriccion === "ORDEN_COMPRA" && diasOC > 0) {
                        m.posologia = m.posologia.replace(/\s*\[OC:\s*\d+\]/ig, "") + ` [OC:${diasOC}]`;
                    }
                    const unid = window.calcularDosisFila(m.farmaco, m.via, m.dosis, m.posologia, 1, null);
                    if (m.dias && unid !== "") m.dias[colActiva] = String(unid);
                } else if (nuevoEstado === "RECHAZADO") {
                    const m = datosCama.medicamentos[sol.rowId];
                    if (m.dias) m.dias[colActiva] = "S/I";
                }
            }
            await setDoc(refCama, JSON.parse(JSON.stringify(datosCama)));
        }

        window.mostrarToastFarmacia(
            `Has marcado <b>${sol.medicamento.toUpperCase()}</b> como <b>${nuevoEstado}</b>. El TENS recibirá el aviso en su pantalla.`,
            "Visación Registrada"
        );
    } catch (err) {
        alert("❌ Error al resolver solicitud: " + err.message);
    }
};

window.archivarSolicitudVisacion = async function (idSolicitud) {
    try {
        await deleteDoc(doc(window.db, "solicitudes_qf", idSolicitud));
    } catch (err) {
        console.error("Error archivando solicitud:", err);
    }
};

window.archivarTodasVisacionesVisibles = async function () {
    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const esQF = usuario.rol === "Químico Farmacéutico";
    const misServiciosQF = (usuario.serviciosAsignados || window.LISTA_SERVICIOS_BASE).map(s => s.toUpperCase());
    const srvActual = (document.getElementById("servicio")?.value || "").toUpperCase();

    const aBorrar = window.solicitudesVisacionCache.filter(s => {
        if (esQF) return misServiciosQF.includes((s.servicio || "").toUpperCase());
        return s.solicitadoPorRut === usuario.rut || s.solicitadoPorNombre === usuario.nombre || (s.servicio || "").toUpperCase() === srvActual;
    });

    for (const sol of aBorrar) {
        await deleteDoc(doc(window.db, "solicitudes_qf", sol.idSolicitud)).catch(() => { });
    }
};

window.irAPacienteDesdeVisacion = function (servicio, cama) {
    window.cerrarModalBandejaVisacion();
    window.irAPacienteCenso(servicio, cama);
};

// ============================================================================
// 19. MOTOR DE CONSOLIDADO DE MEDICAMENTOS POR SERVICIO (REBAJA DE STOCK)
// ============================================================================
window.datosConsolidadoServicioActual = {
    servicio: "",
    fechaSeleccionada: "",
    fechasDisponibles: [],
    camasPorFecha: {},
    itemsConsolidados: []
};

window.formatearFechaCortaHoy = function () {
    const hoy = new Date();
    const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    return `${hoy.getDate()}-${meses[hoy.getMonth()]}`;
};

window.abrirModalConsolidadoServicio = async function () {
    const servicioActivo = (document.getElementById("servicio")?.value || "").trim().toUpperCase();
    if (!servicioActivo) {
        alert("⚠️ Seleccione primero un Servicio Clínico para calcular su consolidado.");
        return;
    }

    let modal = document.getElementById("modal-consolidado-servicio");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-consolidado-servicio";
        modal.className = "modal-overlay";
        modal.style.cssText = "z-index: 9999999; display: none;";
        modal.innerHTML = `
            <div class="modal-container" style="width: 860px; max-width: 96vw; max-height: 90vh; display: flex; flex-direction: column;">
                <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 15px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span class="material-icons-round icon" style="color: #b388ff; font-size: 38px; background: rgba(124, 77, 255, 0.15); padding: 10px; border-radius: 50%;">inventory</span>
                        <div>
                            <div id="titulo-modal-consolidado" style="font-size: 19px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">
                                CONSOLIDADO DE MEDICAMENTOS ENTREGADOS
                            </div>
                            <div id="subtitulo-modal-consolidado" style="color: var(--text-muted); font-size: 12px; margin-top: 2px;">
                                Sumatoria automática de unidades despachadas en todas las camas del servicio para rebaja de stock.
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="window.cerrarModalConsolidadoServicio()" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>

                <!-- Barra de controles: Servicio, Fecha de Despacho y Buscador Rápido -->
                <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; background: rgba(0,0,0,0.2); padding: 12px 15px; border-radius: 12px; margin-top: 12px; border: 1px solid var(--glass-border);">
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <span style="font-size: 11px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase;">Servicio:</span>
                        <select id="select-consolidado-servicio" class="login-input" style="margin: 0; padding: 6px 10px; font-size: 12px; font-weight: 800; width: auto;" onchange="window.cargarDatosConsolidadoServicio(this.value)"></select>
                    </div>

                    <div style="display: flex; align-items: center; gap: 6px;">
                        <span style="font-size: 11px; font-weight: 800; color: var(--accent-green); text-transform: uppercase;">Fecha a Rebajar:</span>
                        <select id="select-consolidado-fecha" class="login-input" style="margin: 0; padding: 6px 10px; font-size: 12px; font-weight: 800; width: auto;" onchange="window.recalcularConsolidadoPorFecha(this.value)"></select>
                    </div>

                    <div style="flex: 1; min-width: 180px;">
                        <input type="text" id="input-filtrar-consolidado" class="login-input" style="margin: 0; padding: 6px 12px; font-size: 12px; width: 100%;" placeholder="🔍 Filtrar fármaco en la lista..." oninput="window.renderizarTablaConsolidado()">
                    </div>
                </div>

                <!-- Tarjetas de resumen rápido -->
                <div id="resumen-kpis-consolidado" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 12px;"></div>

                <!-- Tabla de medicamentos consolidados -->
                <div id="contenedor-tabla-consolidado" style="flex: 1; overflow-y: auto; max-height: 400px; margin-top: 12px; border: 1px solid var(--glass-border); border-radius: 12px; background: rgba(0,0,0,0.12);"></div>

                <div class="modal-actions" style="margin-top: 15px; justify-content: space-between; gap: 12px;">
                    <button type="button" class="btn-entendido" onclick="window.cerrarModalConsolidadoServicio()">CERRAR</button>
                    <button type="button" class="btn-validar" style="background: linear-gradient(135deg, #7c4dff, #651fff); color: #fff; font-weight: 900; display: flex; align-items: center; gap: 8px; padding: 10px 22px;" onclick="window.imprimirConsolidadoServicio()">
                        <span class="material-icons-round" style="font-size: 18px;">print</span>
                        IMPRIMIR HOJA DE CARGO / REBAJA DE STOCK
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    // Poblar selector de servicios
    const selSrv = document.getElementById("select-consolidado-servicio");
    const listaServicios = (window.datosGlobales?.servicios?.length > 0) ? window.datosGlobales.servicios : window.LISTA_SERVICIOS_BASE;
    selSrv.innerHTML = listaServicios.map(s => `<option value="${s.toUpperCase()}" ${s.toUpperCase() === servicioActivo ? "selected" : ""}>${s.toUpperCase()}</option>`).join("");

    modal.style.display = "flex";
    setTimeout(() => modal.classList.add("show"), 15);

    // Asegurar que la cama actualmente abierta esté guardada antes de sumar todo el servicio
    const srvActualDOM = document.getElementById("servicio")?.value;
    const camaActualDOM = document.getElementById("cama")?.value;
    if (srvActualDOM && camaActualDOM && window.hayCambiosSinGuardar) {
        await window.ejecutarGuardadoSilencioso(srvActualDOM, camaActualDOM);
    }

    await window.cargarDatosConsolidadoServicio(servicioActivo);
};

window.cerrarModalConsolidadoServicio = function () {
    const modal = document.getElementById("modal-consolidado-servicio");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 250);
};

window.cargarDatosConsolidadoServicio = async function (servicioElegido) {
    const contenedor = document.getElementById("contenedor-tabla-consolidado");
    if (contenedor) {
        contenedor.innerHTML = `
            <div style="text-align: center; padding: 45px 20px; color: var(--text-muted); font-size: 13px;">
                <span class="material-icons-round" style="font-size: 36px; color: var(--accent-blue); animation: spin 1.5s linear infinite; display: block; margin-bottom: 10px;">sync</span>
                Escaneando todas las camas activas de <b>${servicioElegido}</b>...
            </div>`;
    }

    try {
        const snap = await getDocs(collection(window.db, "camas_activas"));
        const camasDelServicio = [];

        snap.forEach(docSnap => {
            const d = docSnap.data();
            if (d && (d.servicio || "").trim().toUpperCase() === servicioElegido.toUpperCase() && d.medicamentos && d.medicamentos.length > 0) {
                camasDelServicio.push(d);
            }
        });

        window.datosConsolidadoServicioActual.servicio = servicioElegido.toUpperCase();
        window.datosConsolidadoServicioActual.camasRaw = camasDelServicio;

        // Extraer todas las fechas únicas presentes en las cabeceras de este servicio
        const setFechas = new Set();
        const fechaHoyStr = window.formatearFechaCortaHoy().toLowerCase();

        camasDelServicio.forEach(camaObj => {
            (camaObj.fechasCabecera || []).forEach(f => {
                if (f && f.trim() !== "") setFechas.add(f.trim().toLowerCase());
            });
        });

        const fechasArray = Array.from(setFechas);
        const selFecha = document.getElementById("select-consolidado-fecha");

        if (fechasArray.length === 0) {
            selFecha.innerHTML = `<option value="ULTIMO_DIA">Último día activo de cada cama</option>`;
            window.recalcularConsolidadoPorFecha("ULTIMO_DIA");
            return;
        }

        // Priorizar la fecha de hoy si existe; si no, la última fecha registrada
        let fechaPorDefecto = fechasArray.includes(fechaHoyStr) ? fechaHoyStr : fechasArray[fechasArray.length - 1];

        selFecha.innerHTML = `
            ${fechasArray.map(f => `<option value="${f}" ${f === fechaPorDefecto ? "selected" : ""}>📅 Fecha: ${f.toUpperCase()}${f === fechaHoyStr ? " (HOY)" : ""}</option>`).join("")}
            <option value="ULTIMO_DIA">⚡ Última columna activa de cada cama</option>
        `;

        window.recalcularConsolidadoPorFecha(fechaPorDefecto);
    } catch (err) {
        console.error("Error calculando consolidado:", err);
        if (contenedor) {
            contenedor.innerHTML = `<div style="text-align:center; padding:30px; color:var(--accent-red);">❌ Error al conectar con Firestore.</div>`;
        }
    }
};

window.recalcularConsolidadoPorFecha = function (criterioFecha) {
    window.datosConsolidadoServicioActual.fechaSeleccionada = criterioFecha;
    const camas = window.datosConsolidadoServicioActual.camasRaw || [];

    const mapaConsolidado = {};
    let totalPacientesConDespacho = 0;
    let sumaTotalUnidadesGlobal = 0;

    // Ordenar camas numéricamente (Cama 1, Cama 2, ... Cama 17)
    camas.sort((a, b) => {
        const numA = parseInt((a.cama || "").replace(/\D/g, "")) || 999;
        const numB = parseInt((b.cama || "").replace(/\D/g, "")) || 999;
        return numA - numB;
    });

    camas.forEach(camaObj => {
        const cabeceras = (camaObj.fechasCabecera || []).map(f => (f || "").trim().toLowerCase());
        let indicesAConsiderar = [];

        if (criterioFecha === "ULTIMO_DIA") {
            let ultIdx = -1;
            cabeceras.forEach((f, idx) => { if (f !== "") ultIdx = idx; });
            if (ultIdx === -1) ultIdx = 0;
            indicesAConsiderar.push(ultIdx);
        } else {
            cabeceras.forEach((f, idx) => {
                if (f === criterioFecha.toLowerCase()) indicesAConsiderar.push(idx);
            });
        }

        if (indicesAConsiderar.length === 0) return;

        let pacienteRecibioAlgo = false;

        (camaObj.medicamentos || []).forEach(med => {
            const nombreOriginal = (med.farmaco || "").trim();
            if (!nombreOriginal) return;

            let sumaMedEnEstaCama = 0;
            indicesAConsiderar.forEach(colIdx => {
                const rawVal = (med.dias && med.dias[colIdx] !== undefined) ? String(med.dias[colIdx]) : "";
                // Limpiar check "✓" y espacios
                const limpio = rawVal.replace("✓", "").trim().toUpperCase();

                // Ignorar "T" (Tiene saldo), "S/I" (Sin indicación), "-" o vacío
                if (!limpio || limpio === "T" || limpio === "S/I" || limpio === "-") return;

                const numero = parseFloat(limpio.replace(",", "."));
                if (!isNaN(numero) && numero > 0) {
                    sumaMedEnEstaCama += numero;
                }
            });

            if (sumaMedEnEstaCama > 0) {
                pacienteRecibioAlgo = true;
                sumaTotalUnidadesGlobal += sumaMedEnEstaCama;

                const claveNorm = window.quitarTildes(nombreOriginal.toLowerCase());
                if (!mapaConsolidado[claveNorm]) {
                    mapaConsolidado[claveNorm] = {
                        nombre: nombreOriginal,
                        via: (med.via || "").toUpperCase(),
                        totalUnidades: 0,
                        detalleCamas: []
                    };
                }
                mapaConsolidado[claveNorm].totalUnidades += sumaMedEnEstaCama;
                mapaConsolidado[claveNorm].detalleCamas.push({
                    cama: camaObj.cama || "S/C",
                    paciente: camaObj.nombre || "Paciente",
                    cantidad: sumaMedEnEstaCama
                });
            }
        });

        if (pacienteRecibioAlgo) totalPacientesConDespacho++;
    });

    const listaOrdenada = Object.values(mapaConsolidado).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    window.datosConsolidadoServicioActual.itemsConsolidados = listaOrdenada;
    window.datosConsolidadoServicioActual.totalPacientes = totalPacientesConDespacho;
    window.datosConsolidadoServicioActual.sumaTotalUnidadesGlobal = sumaTotalUnidadesGlobal;

    window.renderizarTablaConsolidado();
};

window.renderizarTablaConsolidado = function () {
    const contenedor = document.getElementById("contenedor-tabla-consolidado");
    const kpis = document.getElementById("resumen-kpis-consolidado");
    const filtro = window.quitarTildes((document.getElementById("input-filtrar-consolidado")?.value || "").trim().toLowerCase());

    const datos = window.datosConsolidadoServicioActual;
    const items = (datos.itemsConsolidados || []).filter(item =>
        !filtro || window.quitarTildes(item.nombre.toLowerCase()).includes(filtro)
    );

    if (kpis) {
        kpis.innerHTML = `
            <div style="background: rgba(64,196,255,0.08); border: 1px solid rgba(64,196,255,0.3); padding: 10px 15px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 11px; font-weight: 800; color: var(--text-muted); text-transform: uppercase;">Camas con Despacho</span>
                <b style="font-size: 18px; color: var(--accent-blue);">${datos.totalPacientes || 0}</b>
            </div>
            <div style="background: rgba(124,77,255,0.1); border: 1px solid rgba(124,77,255,0.35); padding: 10px 15px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 11px; font-weight: 800; color: var(--text-muted); text-transform: uppercase;">Fármacos Distintos</span>
                <b style="font-size: 18px; color: #b388ff;">${(datos.itemsConsolidados || []).length}</b>
            </div>
            <div style="background: rgba(0,230,118,0.08); border: 1px solid rgba(0,230,118,0.3); padding: 10px 15px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 11px; font-weight: 800; color: var(--text-muted); text-transform: uppercase;">Total Unidades a Rebajar</span>
                <b style="font-size: 18px; color: var(--accent-green);">${datos.sumaTotalUnidadesGlobal || 0}</b>
            </div>
        `;
    }

    if (!contenedor) return;

    if (items.length === 0) {
        contenedor.innerHTML = `
            <div style="text-align: center; padding: 45px 20px; color: var(--text-muted); font-size: 13px;">
                <span class="material-icons-round" style="font-size: 40px; display: block; margin-bottom: 8px; opacity: 0.4;">inventory_2</span>
                No se encontraron medicamentos con unidades numéricas despachadas para la fecha seleccionada.
            </div>`;
        return;
    }

    contenedor.innerHTML = `
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
                <tr style="background: rgba(0,0,0,0.35); color: var(--accent-blue); text-transform: uppercase; font-size: 11px; position: sticky; top: 0; z-index: 5;">
                    <th style="padding: 10px 15px; text-align: left; border-bottom: 1px solid var(--glass-border);">Medicamento (Arsenal)</th>
                    <th style="padding: 10px; text-align: center; border-bottom: 1px solid var(--glass-border); width: 65px;">Vía</th>
                    <th style="padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--glass-border);">Desglose por Cama</th>
                    <th style="padding: 10px 18px; text-align: right; border-bottom: 1px solid var(--glass-border); width: 120px;">Total Entregado</th>
                </tr>
            </thead>
            <tbody>
                ${items.map((item, idx) => {
                    const badgesCamas = item.detalleCamas.map(d =>
                        `<span style="display:inline-block; background:rgba(255,255,255,0.06); border:1px solid var(--glass-border); padding:2px 7px; border-radius:6px; font-size:11px; margin:2px;" title="${d.paciente}">${d.cama}: <b style="color:var(--accent-blue);">${d.cantidad}</b></span>`
                    ).join(" ");

                    return `
                        <tr style="border-bottom: 1px solid rgba(255,255,255,0.05); background: ${idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)'};">
                            <td style="padding: 10px 15px; font-weight: 800; color: var(--text-main);">${item.nombre}</td>
                            <td style="padding: 10px; text-align: center; font-weight: 700; color: var(--text-muted); font-size: 11px;">${item.via || "-"}</td>
                            <td style="padding: 8px 12px;">${badgesCamas}</td>
                            <td style="padding: 10px 18px; text-align: right; font-size: 16px; font-weight: 900; color: var(--accent-green);">${item.totalUnidades}</td>
                        </tr>
                    `;
                }).join("")}
            </tbody>
        </table>
    `;
};

window.imprimirConsolidadoServicio = function () {
    const datos = window.datosConsolidadoServicioActual;
    if (!datos.itemsConsolidados || datos.itemsConsolidados.length === 0) {
        alert("⚠️ No hay medicamentos consolidados para imprimir en esta fecha.");
        return;
    }

    const fechaImpresion = new Date().toLocaleDateString('es-CL');
    const horaImpresion = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const etiquetaFecha = datos.fechaSeleccionada === "ULTIMO_DIA" ? "Último Día Activo" : datos.fechaSeleccionada.toUpperCase();

    const filasHTML = datos.itemsConsolidados.map((item, idx) => {
        const resumenCamas = item.detalleCamas.map(d => `${d.cama.replace(/Cama\s*/i, 'C')}(${d.cantidad})`).join(", ");
        return `
            <tr>
                <td style="text-align: center; font-weight: 700; color: #555;">${idx + 1}</td>
                <td style="font-weight: 800; font-size: 12.5px;">${item.nombre}</td>
                <td style="text-align: center; font-weight: 700; font-size: 11px;">${item.via || "-"}</td>
                <td style="font-size: 10.5px; color: #333;">${resumenCamas}</td>
                <td style="text-align: center; font-size: 15px; font-weight: 900;">${item.totalUnidades}</td>
                <td style="text-align: center;"><div style="width: 14px; height: 14px; border: 1.5px solid #000; margin: 0 auto; border-radius: 3px;"></div></td>
            </tr>
        `;
    }).join("");

    const html = `
        <html>
        <head>
            <title>Consolidado ${datos.servicio} - ${etiquetaFecha}</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap');
                body { font-family: 'Inter', sans-serif; padding: 15px; color: #000; margin: 0; }
                .header-box { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 12px; }
                .header-box h1 { margin: 0; font-size: 18px; font-weight: 900; text-transform: uppercase; }
                .header-box p { margin: 3px 0 0 0; font-size: 11px; color: #333; font-weight: 600; }
                .meta-bar { display: flex; justify-content: space-between; background: #f2f2f7; border: 1px solid #000; padding: 8px 12px; border-radius: 6px; font-size: 11.5px; font-weight: 700; margin-bottom: 12px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #000; padding: 6px 8px; }
                th { background: #e5e5ea; font-size: 10.5px; text-transform: uppercase; font-weight: 900; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                tr { page-break-inside: avoid; }
                @media print {
                    @page { margin: 10mm; size: letter portrait; }
                    body { padding: 0; }
                }
            </style>
        </head>
        <body>
            <div class="header-box">
                <div>
                    <h1>Planilla de Cargo y Rebaja de Stock por Servicio</h1>
                    <p>Farmacia Hospitalaria · Hospital El Pino · Generado el ${fechaImpresion} a las ${horaImpresion}</p>
                </div>
                <div style="text-align: right; font-size: 11px;">
                    <b>Responsable:</b> ${usuario.nombre || "Farmacia"}<br>
                    <b>Rol:</b> ${usuario.rol || "Clínico"}
                </div>
            </div>

            <div class="meta-bar">
                <span>🏥 SERVICIO: ${datos.servicio}</span>
                <span>📅 FECHA DESPACHO: ${etiquetaFecha}</span>
                <span>🛏️ CAMAS CON DESPACHO: ${datos.totalPacientes}</span>
                <span>💊 TOTAL ÍTEMS: ${datos.itemsConsolidados.length} (${datos.sumaTotalUnidadesGlobal} uds.)</span>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width: 30px;">N°</th>
                        <th style="text-align: left;">Medicamento Entregado</th>
                        <th style="width: 45px;">Vía</th>
                        <th style="text-align: left; width: 34%;">Detalle por Cama (Unidades)</th>
                        <th style="width: 85px;">Total Servicio</th>
                        <th style="width: 55px;">Digitado</th>
                    </tr>
                </thead>
                <tbody>
                    ${filasHTML}
                </tbody>
            </table>
        </body>
        </html>
    `;

    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    setTimeout(() => { win.print(); }, 300);
};

// ============================================================================
// 20. PROTOCOLO INSTITUCIONAL DE ALBÚMINA HUMANA 20% (SOPORTE ESTADO RECHAZADO + BOTÓN RESOLVER)
// ============================================================================
window.autorizacionesPorFila = window.autorizacionesPorFila || {};

window.CATALOGO_PROTOCOLO_ALBUMina = {
    "PARACENTESIS": {
        id: "PARACENTESIS",
        nombre: "Paracentesis de gran volumen (>5 L)",
        dosisDia: "6-8 g por cada litro de ascitis evacuado (Dosis habitual 30-60 g)",
        maxGramos: 100,
        maxFrascos: 10,
        maxDias: 1,
        textoDuracion: "N/A (1 procedimiento)",
        consideraciones: "No requiere dosis repetidas salvo nuevo procedimiento."
    },
    "PBE": {
        id: "PBE",
        nombre: "Peritonitis bacteriana espontánea (PBE)",
        dosisDia: "Día 1: 1,5 g/kg (máx. 100 g) | Día 3: 1 g/kg (máx. 100 g)",
        maxGramos: 200,
        maxFrascos: 20,
        maxDias: 3,
        textoDuracion: "3 días (Dosis en día 1 y luego día 3)",
        consideraciones: "Administrar junto con antibióticos."
    },
    "SHR_AKI": {
        id: "SHR_AKI",
        nombre: "Síndrome hepatorrenal (SHR-AKI)",
        dosisDia: "Día 1-2: 1 g/kg/día (máx. 100 g/día) | Día 3 a mayor: 25-50 g/día",
        maxGramos: 450,
        maxFrascos: 45,
        maxDias: 10,
        textoDuracion: "10 días",
        consideraciones: "Asociar a terlipresina. Suspender si no responde tras 7 días o presenta sobrecarga de volumen."
    },
    "SHOCK_SEPTICO": {
        id: "SHOCK_SEPTICO",
        nombre: "Shock séptico",
        dosisDia: "60 g / 24 horas",
        maxGramos: 180,
        maxFrascos: 18,
        maxDias: 3,
        textoDuracion: "3 días",
        consideraciones: "Segunda línea. No constituye cristaloides. Sin beneficio demostrado sobre mortalidad."
    },
    "HIPOTENSION_INTRADIALITICA": {
        id: "HIPOTENSION_INTRADIALITICA",
        nombre: "Hipotensión intradialítica",
        dosisDia: "20-30 g / sesión",
        maxGramos: 30,
        maxFrascos: 3,
        maxDias: 1,
        textoDuracion: "N/A (Por sesión)",
        consideraciones: "Reservar para pacientes refractarios a solución salina."
    },
    "EDEMA_REFRACTARIO": {
        id: "EDEMA_REFRACTARIO",
        nombre: "Edema severo y refractario con hipoalbuminemia",
        dosisDia: "20-60 g/día (10-20 g junto a diurético)",
        maxGramos: 120,
        maxFrascos: 12,
        maxDias: 2,
        textoDuracion: "2 días",
        consideraciones: "Solo si albúmina < 2,5 g/dL, y refractaria a diuréticos. Suspender cuando albúmina > 2,5 g/dL o mejore el edema."
    },
    "GRAN_QUEMADO": {
        id: "GRAN_QUEMADO",
        nombre: "Gran quemado (>20% SCT) y Necrosis Epidérmica Tóxica",
        dosisDia: "10-20 g cada 20 minutos",
        maxGramos: null,
        maxFrascos: null,
        maxDias: null,
        textoDuracion: "Según evolución",
        consideraciones: "Utilizar como complemento de cristaloides cuando éstas sean insuficientes o exista hipoalbuminemia severa < 2,5 g/dL."
    },
    "OTRO": {
        id: "OTRO",
        nombre: "Otro diagnóstico (Fuera de protocolo - Escritura libre)",
        dosisDia: "Según indicación médica (Fuera de guía estándar)",
        maxGramos: null,
        maxFrascos: null,
        maxDias: null,
        textoDuracion: "Sujeto a autorización por Jefe de Servicio",
        consideraciones: "Indicación fuera de protocolo estándar. Requiere justificación clínica, receta SIDRA y autorización por Jefe de Servicio."
    }
};

window.obtenerColumnaDiaActivaGrilla = function () {
    let colActiva = 0;
    const headersF = document.querySelectorAll(".header-fecha");
    for (let i = 0; i < headersF.length; i++) {
        if (headersF[i].value.trim() !== "") colActiva = i;
    }
    return colActiva;
};

// 1. Base de datos de Médicos auto-aprendible sincronizada con window.medicosData
window.cargarMedicosPersonalizadosFirestore = async function () {
    if (!window.db) return;
    try {
        const snap = await getDocs(collection(window.db, "medicos_personalizados"));
        if (!Array.isArray(window.medicosData)) window.medicosData = [];

        snap.forEach(docSnap => {
            const m = docSnap.data();
            if (m && m.nombre) {
                const yaExiste = window.medicosData.some(
                    x => window.quitarTildes((x.nombre || "").toLowerCase()) === window.quitarTildes(m.nombre.toLowerCase())
                );
                if (!yaExiste) {
                    window.medicosData.push({ nombre: m.nombre.toUpperCase(), rut: m.rut || "S/R" });
                }
            }
        });
        window.refrescarDatalistMedicosDOM();
    } catch (e) {
        console.warn("Aviso al cargar médicos personalizados:", e);
    }
};

window.refrescarDatalistMedicosDOM = function () {
    const dl = document.getElementById("medicosList");
    if (!dl || !Array.isArray(window.medicosData)) return;
    dl.innerHTML = window.medicosData
        .map(m => `<option value="${m.nombre}">${m.rut || ""}</option>`)
        .join("");
};

window.guardarMedicoNuevoSiNoExiste = async function (nombreRaw, rutRaw) {
    const nombreLimpio = (nombreRaw || "").trim().toUpperCase();
    const rutLimpio = (rutRaw || "").trim().toUpperCase() || "S/R";
    if (!nombreLimpio) return;

    if (!Array.isArray(window.medicosData)) window.medicosData = [];

    const idxExistente = window.medicosData.findIndex(
        m => window.quitarTildes((m.nombre || "").toLowerCase()) === window.quitarTildes(nombreLimpio.toLowerCase())
    );

    if (idxExistente === -1) {
        window.medicosData.push({ nombre: nombreLimpio, rut: rutLimpio });
        window.refrescarDatalistMedicosDOM();
        if (window.db) {
            try {
                const idDoc = nombreLimpio.replace(/[^A-Z0-9]/g, "_").substring(0, 50);
                await setDoc(doc(window.db, "medicos_personalizados", idDoc), {
                    nombre: nombreLimpio,
                    rut: rutLimpio,
                    actualizado: new Date().toISOString()
                }, { merge: true });
            } catch (e) {
                console.warn("No se pudo guardar el nuevo médico en Firestore:", e);
            }
        }
    } else if (rutLimpio !== "S/R" && (!window.medicosData[idxExistente].rut || window.medicosData[idxExistente].rut === "S/R")) {
        window.medicosData[idxExistente].rut = rutLimpio;
        window.refrescarDatalistMedicosDOM();
    }
};

window.configurarAutocompletadoBidireccionalMedico = function () {
    const inpNombre = document.getElementById("modal-medNombre");
    const inpRut = document.getElementById("modal-medRut");
    if (!inpNombre || !inpRut || inpRut.dataset.bidireccional === "true") return;

    inpRut.dataset.bidireccional = "true";
    inpRut.addEventListener("input", function () {
        const valRut = inpRut.value.trim().toLowerCase().replace(/\./g, "");
        if (valRut.length < 4 || !Array.isArray(window.medicosData)) return;
        const encontrado = window.medicosData.find(
            m => (m.rut || "").toLowerCase().replace(/\./g, "") === valRut
        );
        if (encontrado && !inpNombre.value.trim()) {
            inpNombre.value = encontrado.nombre;
        }
    });
};

setTimeout(() => {
    window.cargarMedicosPersonalizadosFirestore();
    window.configurarAutocompletadoBidireccionalMedico();
}, 1800);

// 2. Cálculo exacto de Frascos, Gramos (1 frasco = 10 g) y Días de Albúmina
window.calcularMetricasAlbuminaFila = function (fila, incluirProyeccionHoySiVacio = true) {
    const inputs = fila.querySelectorAll("input");
    const colActiva = window.obtenerColumnaDiaActivaGrilla();
    let totalFrascos = 0;
    let diasActivos = 0;
    let tieneValorOSiEnColActiva = false;

    for (let d = 5; d < inputs.length; d++) {
        const raw = (inputs[d].value || "").replace("✓", "").trim().toUpperCase();
        if (!raw || raw === "-") continue;

        if (raw === "S/I") {
            if ((d - 5) === colActiva) tieneValorOSiEnColActiva = true;
            continue;
        }

        if (raw === "T") {
            diasActivos++;
            if ((d - 5) === colActiva) tieneValorOSiEnColActiva = true;
        } else {
            const num = parseFloat(raw.replace(",", "."));
            if (!isNaN(num) && num > 0) {
                totalFrascos += num;
                diasActivos++;
                if ((d - 5) === colActiva) tieneValorOSiEnColActiva = true;
            }
        }
    }

    const medTxt = inputs[0]?.value || "";
    const viaTxt = inputs[1]?.value || "";
    const dosTxt = inputs[2]?.value || "";
    const posTxt = inputs[3]?.value || "";
    const factorDesp = typeof window.obtenerFactorDespachoActivo === "function" ? window.obtenerFactorDespachoActivo() : 1;
    const frascosCalculadosHoy = parseFloat(window.calcularDosisFila(medTxt, viaTxt, dosTxt, posTxt, factorDesp, null)) || 0;

    if (incluirProyeccionHoySiVacio && !tieneValorOSiEnColActiva && frascosCalculadosHoy > 0) {
        totalFrascos += frascosCalculadosHoy;
        diasActivos += 1;
    }

    return {
        frascos: totalFrascos,
        gramos: totalFrascos * 10,
        dias: Math.max(1, diasActivos),
        frascosCalculadosHoy: frascosCalculadosHoy,
        colActiva: colActiva
    };
};

window.sincronizarUnidadesDiaActivoAlbumina = function (fila, modoAccion) {
    if (!fila) return;
    const inputs = fila.querySelectorAll("input");
    const colActiva = window.obtenerColumnaDiaActivaGrilla();
    const celdaHoy = inputs[5 + colActiva];
    if (!celdaHoy) return;

    const valActual = celdaHoy.value.replace("✓", "").trim().toUpperCase();

    if (modoAccion === "RECHAZADO") {
        // Si fue rechazado, estampar "S/I" en rojo
        celdaHoy.value = "S/I";
        window.syncCheckUI(celdaHoy);
        return;
    }

    if (modoAccion === "BLOQUEAR") {
        if (valActual === "S/I" || valActual === "-") return;
        celdaHoy.value = "";
        delete celdaHoy.dataset.manual;
        window.syncCheckUI(celdaHoy);
    } else if (modoAccion === "LIBERAR") {
        // Si estaba vacío o tenía "S/I" de un rechazo previo y ahora decidieron autorizarlo, poner las unidades
        if (valActual === "" || valActual === "S/I") {
            delete celdaHoy.dataset.omitidoConciliacion;
            delete celdaHoy.dataset.manual;
            const factorDesp = typeof window.obtenerFactorDespachoActivo === "function" ? window.obtenerFactorDespachoActivo() : 1;
            const unid = window.calcularDosisFila(inputs[0].value, inputs[1].value, inputs[2].value, inputs[3].value, factorDesp, null);
            if (unid !== "") {
                celdaHoy.value = unid;
                celdaHoy.style.color = "var(--text-main)";
                celdaHoy.style.fontWeight = "900";
                window.syncCheckUI(celdaHoy);
            }
        }
    }
};

// 3. Evaluador con soporte explícito para RECHAZADO (por QF o por Receta SIDRA = NO)
window.evaluarEstadoProtocoloAlbumina = function (fila) {
    window.autorizacionesPorFila = window.autorizacionesPorFila || {};
    const rowId = fila.dataset.row;
    const metricas = window.calcularMetricasAlbuminaFila(fila, true);
    const nombreMed = (fila.querySelectorAll("input")[0]?.value || "").trim().toLowerCase();
    const firmaAlb = `${rowId}|${nombreMed}`;

    let reg = window.medicamentosPendientes?.[firmaAlb] || window.autorizacionesPorFila[rowId];

    if (!reg || (!reg.esProtocoloAlbumina && reg.tipo !== "ALBUMINA")) {
        return {
            cumple: false,
            codigo: "SIN_PROTOCOLO",
            etiquetaBoton: "⚠️ REQ. DIAG/SIDRA",
            motivo: "El despacho de Albúmina Humana 20% requiere seleccionar un Diagnóstico del protocolo institucional y registrar la Receta SIDRA del día.",
            metricas
        };
    }

    const proto = window.CATALOGO_PROTOCOLO_ALBUMina[reg.diagnosticoId] || window.CATALOGO_PROTOCOLO_ALBUMina["SHOCK_SEPTICO"];
    const nombreDiagMostrar = reg.diagnosticoId === "OTRO" ? (reg.diagnosticoOtroTexto || "Otro diagnóstico") : proto.nombre;
    const colAutorizadaPrevia = reg.colDiaAutorizado !== undefined ? reg.colDiaAutorizado : -1;
    const esMismoDiaValidado = (colAutorizadaPrevia === metricas.colActiva);

    // 1° Si fue RECHAZADO por QF o marcado con Receta = NO en el día activo
    if (reg.estado === "RECHAZADO" || (esMismoDiaValidado && reg.recetaSidra === "NO")) {
        return {
            cumple: false,
            codigo: "RECHAZADO_QF",
            etiquetaBoton: "❌ RECHAZADO QF",
            motivo: reg.observacionQF || `Sin autorización / Sin Receta SIDRA (${nombreDiagMostrar})`,
            metricas,
            proto
        };
    }

    const excedeGramos = proto.maxGramos !== null && metricas.gramos > proto.maxGramos;
    const excedeDias = proto.maxDias !== null && metricas.dias > proto.maxDias;

    // 2° Si supera los días máximos o gramos máximos estipulados en el protocolo
    if (excedeGramos || excedeDias) {
        let detalleExceso = [];
        if (excedeDias) {
            detalleExceso.push(`el paciente cursa el <b>Día ${metricas.dias}</b> de tratamiento (máximo permitido: <b>${proto.maxDias} días</b>)`);
        }
        if (excedeGramos) {
            detalleExceso.push(`la dosis acumulada de <b>${metricas.gramos} g (${metricas.frascos} frascos)</b> supera el tope de <b>${proto.maxGramos} g (${proto.maxFrascos} frascos)</b>`);
        }

        const tieneExtensionValidaHoy = esMismoDiaValidado &&
            reg.recetaSidra === "SI" &&
            reg.extensionJefeAutorizada === true &&
            metricas.gramos <= (reg.gramosAutorizadosExtension || 0) &&
            metricas.dias <= (reg.diasAutorizadosExtension || 0);

        if (tieneExtensionValidaHoy) {
            return {
                cumple: true,
                codigo: "EXTENSION_OK",
                etiquetaBoton: "✅ EXT. JEFE OK",
                motivo: `Extensión fuera de protocolo autorizada por Jefe de Servicio (${reg.medico || "Médico"}) para Día ${metricas.dias}.`,
                metricas,
                proto
            };
        }

        return {
            cumple: false,
            codigo: "LIMITE_ALCANZADO",
            etiquetaBoton: "🚨 LÍMITE SUPERADO",
            motivo: `🚨 PACIENTE FUERA DE PROTOCOLO (${nombreDiagMostrar}): Se ha superado el límite porque ${detalleExceso.join(" y ")}. Requiere Autorización Excepcional por Jefe de Servicio + Receta SIDRA del día.`,
            metricas,
            proto
        };
    }

    // 3° Si cambió al siguiente día y falta validar Receta SIDRA hoy
    if (!esMismoDiaValidado) {
        return {
            cumple: false,
            codigo: "NUEVO_DIA_SIDRA",
            etiquetaBoton: "⚠️ SIDRA DÍA " + (metricas.colActiva + 1),
            motivo: `Nuevo día de tratamiento (Día ${metricas.dias} de ${proto.maxDias || "∞"} · Diagnóstico: ${nombreDiagMostrar}). Confirme la Receta SIDRA de hoy antes de despachar.`,
            metricas,
            proto
        };
    }

    // 4° Si la receta SIDRA de hoy quedó como PENDIENTE
    if (reg.recetaSidra !== "SI" || reg.estado === "PENDIENTE") {
        return {
            cumple: false,
            codigo: "FALTA_RECETA",
            etiquetaBoton: "⏳ PENDIENTE QF",
            motivo: `Diagnóstico: ${nombreDiagMostrar}. Enviado a visación QF / Esperando Receta SIDRA.`,
            metricas,
            proto
        };
    }

    return {
        cumple: true,
        codigo: "OK",
        etiquetaBoton: "✅ ALBÚMINA OK",
        motivo: `Protocolo activo hoy: ${nombreDiagMostrar} (${metricas.gramos}/${proto.maxGramos || "∞"} g · Día ${metricas.dias}/${proto.maxDias || "∞"} · Receta SIDRA: SÍ).`,
        metricas,
        proto
    };
};

// 4. Inyección de la Interfaz Clínica de Albúmina
window.renderizarPanelModalAlbumina = function (fila) {
    const cajaMensaje = document.getElementById("modal-mensaje");
    if (!cajaMensaje) return;

    window.autorizacionesPorFila = window.autorizacionesPorFila || {};
    const rowId = fila.dataset.row;
    const nombreMed = (fila.querySelectorAll("input")[0]?.value || "").trim().toLowerCase();
    const firmaAlb = `${rowId}|${nombreMed}`;
    const regPrevio = window.medicamentosPendientes?.[firmaAlb] || window.autorizacionesPorFila[rowId] || {};
    const estado = window.evaluarEstadoProtocoloAlbumina(fila);
    const diagInicial = regPrevio.diagnosticoId || "SHOCK_SEPTICO";
    const recetaInicial = (estado.codigo === "NUEVO_DIA_SIDRA" || estado.codigo === "LIMITE_ALCANZADO" || estado.codigo === "RECHAZADO_QF") ? "SI" : (regPrevio.recetaSidra || "SI");
    const otroTextoInicial = regPrevio.diagnosticoOtroTexto || "";

    const opcionesSelect = Object.values(window.CATALOGO_PROTOCOLO_ALBUMina).map(p =>
        `<option value="${p.id}" ${p.id === diagInicial ? "selected" : ""}>${p.nombre}</option>`
    ).join("");

    cajaMensaje.innerHTML = `
        <div style="text-align: left; display: flex; flex-direction: column; gap: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border-bottom: 1px solid var(--glass-border); padding-bottom: 8px;">
                <div>
                    <span class="alb-subtitulo-guia" style="font-size: 11px; font-weight: 900; color: #ffab00; text-transform: uppercase;">Guía Farmacoterapéutica · Control Diario SIDRA</span>
                    <div style="font-size: 14px; font-weight: 900; color: var(--text-main);">ALBÚMINA HUMANA 20% (10 g / 50 mL)</div>
                </div>
                <div class="alb-badge-proyeccion" style="background: rgba(64,196,255,0.14); border: 1.5px solid var(--accent-blue); padding: 5px 10px; border-radius: 8px; font-size: 11.5px; font-weight: 800; color: var(--accent-blue);">
                    Proyección con Hoy: <b>${estado.metricas.gramos} g</b> (${estado.metricas.frascos} fcos) · <b>Día ${estado.metricas.dias}</b>
                </div>
            </div>

            <div id="alb-banner-estado-dinamico"></div>

            <div>
                <label class="alb-label-paso" style="font-size: 11px; font-weight: 900; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                    1. Seleccione Diagnóstico de Indicación (Protocolo Hospital):
                </label>
                <select id="alb-select-diagnostico" class="login-input" style="margin: 0; width: 100%; padding: 8px 10px; font-weight: 800; font-size: 12.5px; cursor: pointer;" onchange="window.actualizarFichaInformativaAlbumina()">
                    ${opcionesSelect}
                </select>
                <input type="text" id="alb-input-otro-diag" class="login-input" placeholder="Especifique el diagnóstico fuera de protocolo..." value="${otroTextoInicial}" style="margin-top: 6px; width: 100%; padding: 7px 10px; font-size: 12px; display: ${diagInicial === 'OTRO' ? 'block' : 'none'};">
            </div>

            <div id="alb-ficha-tecnica" style="background: rgba(0,0,0,0.28); border: 1px solid var(--glass-border); border-radius: 10px; padding: 10px 12px; font-size: 12px;"></div>

            <div class="alb-box-sidra" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; background: rgba(0,0,0,0.2); padding: 8px 12px; border-radius: 10px; border: 1px solid var(--glass-border);">
                <span style="font-size: 11.5px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">
                    2. ¿Cuenta con Receta SIDRA Hoy?:
                </span>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <label class="alb-radio-si" style="cursor: pointer; display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 900; padding: 5px 10px; border-radius: 6px; background: rgba(0,230,118,0.14); border: 1.5px solid var(--accent-green); color: var(--accent-green);">
                        <input type="radio" name="albRecetaSidra" value="SI" ${recetaInicial === "SI" ? "checked" : ""}> SÍ (Liberar Entrega)
                    </label>
                    <label class="alb-radio-pend" style="cursor: pointer; display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 900; padding: 5px 10px; border-radius: 6px; background: rgba(255,171,0,0.15); border: 1.5px solid #ff9800; color: #ffab00;">
                        <input type="radio" name="albRecetaSidra" value="PENDIENTE" ${recetaInicial === "PENDIENTE" ? "checked" : ""}> PENDIENTE (Enviar a QF)
                    </label>
                    <label class="alb-radio-no" style="cursor: pointer; display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 900; padding: 5px 10px; border-radius: 6px; background: rgba(255,82,82,0.15); border: 1.5px solid var(--accent-red); color: var(--accent-red);">
                        <input type="radio" name="albRecetaSidra" value="NO" ${recetaInicial === "NO" ? "checked" : ""}> NO (Rechazar / S/I)
                    </label>
                </div>
            </div>
        </div>
    `;

    const panelDoctor = document.querySelector(".modal-doctor-panel");
    if (panelDoctor) {
        panelDoctor.innerHTML = `
            <label class="alb-label-paso">3. Médico Prescriptor / Jefe de Servicio que Autoriza (Se guarda si es nuevo)</label>
            <div class="modal-row-inputs">
                <input type="text" id="modal-medNombre" list="medicosList" placeholder="Escriba o seleccione nombre del médico..." onchange="window.autoCompletarRut()" autocomplete="off">
                <input type="text" id="modal-medRut" placeholder="RUT del médico">
            </div>
            <datalist id="medicosList"></datalist>`;
    }
    window.refrescarDatalistMedicosDOM();

    const inpMed = document.getElementById("modal-medNombre");
    const inpRut = document.getElementById("modal-medRut");
    if (inpMed && regPrevio.medico && regPrevio.medico !== "PENDIENTE VISACIÓN QF" && regPrevio.medico !== "SIN RECETA SIDRA") {
        inpMed.value = regPrevio.medico;
    }
    if (inpRut && regPrevio.rut && regPrevio.rut !== "S/R") inpRut.value = regPrevio.rut;

    window.configurarAutocompletadoBidireccionalMedico();
    window.actualizarFichaInformativaAlbumina();
};

window.actualizarFichaInformativaAlbumina = function () {
    const sel = document.getElementById("alb-select-diagnostico");
    const inpOtro = document.getElementById("alb-input-otro-diag");
    const ficha = document.getElementById("alb-ficha-tecnica");
    const banner = document.getElementById("alb-banner-estado-dinamico");
    if (!sel || !ficha) return;

    const id = sel.value;
    if (inpOtro) inpOtro.style.display = (id === "OTRO") ? "block" : "none";

    const proto = window.CATALOGO_PROTOCOLO_ALBUMina[id] || window.CATALOGO_PROTOCOLO_ALBUMina["OTRO"];
    const fila = window.filaActivaModal;
    const metricas = fila ? window.calcularMetricasAlbuminaFila(fila, true) : { frascos: 0, gramos: 0, dias: 1, colActiva: 0, frascosCalculadosHoy: 0 };
    const estadoActual = fila ? window.evaluarEstadoProtocoloAlbumina(fila) : { codigo: "SIN_PROTOCOLO" };

    const textoMaxDosis = proto.maxGramos !== null
        ? `${proto.maxGramos} g (${proto.maxFrascos} frascos)`
        : "Dosis máxima no establecida";

    const alertaGramos = (proto.maxGramos !== null && metricas.gramos > proto.maxGramos);
    const alertaDias = (proto.maxDias !== null && metricas.dias > proto.maxDias);
    const estaFueraDeProtocolo = alertaGramos || alertaDias;

    if (banner) {
        if (estadoActual.codigo === "RECHAZADO_QF") {
            banner.innerHTML = `
                <div class="alb-banner-limite" style="background: rgba(255, 82, 82, 0.18); border: 2px solid var(--accent-red); color: #ff8a80; padding: 10px 12px; border-radius: 8px; font-size: 12px; line-height: 1.45;">
                    <div style="font-weight: 900; font-size: 13px; text-transform: uppercase; margin-bottom: 4px;">
                        ❌ TRATAMIENTO RECHAZADO (${estadoActual.motivo})
                    </div>
                    <div>
                        Si el equipo médico presentó la Receta SIDRA o el Jefe de Servicio autorizó la entrega, seleccione <b>SÍ (Liberar Entrega)</b> abajo e indique el médico para reactivar las unidades.
                    </div>
                    ${estaFueraDeProtocolo ? `
                        <label style="display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(255,82,82,0.4); cursor: pointer; font-weight: 900; font-size: 12px;">
                            <input type="checkbox" id="alb-chk-extension-jefe" style="width: 16px; height: 16px; cursor: pointer;">
                            <span>CONFIRMO QUE CUENTA CON AUTORIZACIÓN DE EXTENSIÓN POR JEFE DE SERVICIO</span>
                        </label>
                    ` : ""}
                </div>
            `;
        } else if (estaFueraDeProtocolo) {
            let razones = [];
            if (alertaDias) razones.push(`cursa el <b>Día ${metricas.dias}</b> (máximo protocolo: <b>${proto.maxDias} días</b>)`);
            if (alertaGramos) razones.push(`acumula <b>${metricas.gramos} g / ${metricas.frascos} fcos</b> (máximo protocolo: <b>${proto.maxGramos} g / ${proto.maxFrascos} fcos</b>)`);

            banner.innerHTML = `
                <div class="alb-banner-limite" style="background: rgba(255, 82, 82, 0.18); border: 2px solid var(--accent-red); color: #ff8a80; padding: 10px 12px; border-radius: 8px; font-size: 12px; line-height: 1.45;">
                    <div style="font-weight: 900; font-size: 13px; text-transform: uppercase; margin-bottom: 4px;">
                        🚨 TRATAMIENTO FUERA DE PROTOCOLO (${proto.nombre.toUpperCase()})
                    </div>
                    <div>
                        El paciente ${razones.join(" y ")}. Según la guía institucional (<i>lo que se cumpla primero</i>), el despacho está <b>bloqueado</b> salvo autorización excepcional por <b>Jefe de Servicio</b>.
                    </div>
                    <label style="display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(255,82,82,0.4); cursor: pointer; font-weight: 900; font-size: 12px;">
                        <input type="checkbox" id="alb-chk-extension-jefe" style="width: 16px; height: 16px; cursor: pointer;">
                        <span>CONFIRMO QUE CUENTA CON AUTORIZACIÓN DE EXTENSIÓN POR JEFE DE SERVICIO</span>
                    </label>
                </div>
            `;
        } else {
            banner.innerHTML = `
                <div class="alb-banner-dia" style="background: rgba(64, 196, 255, 0.14); border: 1.5px solid var(--accent-blue); color: var(--text-main); padding: 8px 12px; border-radius: 8px; font-size: 12px; font-weight: 700;">
                    📅 <b>Validación Diaria Requerida (Columna Día ${metricas.colActiva + 1} · Día ${metricas.dias} de tratamiento):</b> Confirme la Receta SIDRA y el médico prescriptor para liberar las <b>${metricas.frascosCalculadosHoy} unidades</b> de hoy.
                </div>
            `;
        }
    }

    const badgeTipo = document.getElementById("modal-badge-tipo");
    const btnAceptar = document.getElementById("btn-aceptar-dosis");
    if (badgeTipo) {
        badgeTipo.innerText = estadoActual.codigo === "RECHAZADO_QF"
            ? "❌ RECHAZADO (REVISIÓN)"
            : (estaFueraDeProtocolo ? "🚨 FUERA DE PROTOCOLO (LÍMITE SUPERADO)" : `VALIDACIÓN DÍA ${metricas.dias}`);
        badgeTipo.style.background = (estaFueraDeProtocolo || estadoActual.codigo === "RECHAZADO_QF") ? "var(--accent-red)" : "#ff9800";
        badgeTipo.style.color = "#fff";
    }
    if (btnAceptar) {
        btnAceptar.innerText = estaFueraDeProtocolo
            ? "AUTORIZAR EXTENSIÓN (JEFE DE SERVICIO)"
            : "REGISTRAR PROTOCOLO ALBÚMINA";
    }

    ficha.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-bottom: 8px;">
            <div class="alb-card-item" style="background: rgba(255,255,255,0.05); padding: 7px 9px; border-radius: 6px; border-left: 3.5px solid var(--accent-blue);">
                <div class="alb-txt-secundario" style="font-size: 10px; color: var(--text-muted); font-weight: 800; text-transform: uppercase;">Dosis Albúmina / Día</div>
                <div style="font-weight: 800; color: var(--text-main); margin-top: 2px; font-size: 11.5px;">${proto.dosisDia}</div>
            </div>
            <div class="alb-card-item" style="background: rgba(255,255,255,0.05); padding: 7px 9px; border-radius: 6px; border-left: 3.5px solid ${alertaGramos ? 'var(--accent-red)' : 'var(--accent-green)'};">
                <div class="alb-txt-secundario" style="font-size: 10px; color: var(--text-muted); font-weight: 800; text-transform: uppercase;">Dosis Máx. Paciente</div>
                <div class="${alertaGramos ? 'alb-txt-peligro' : 'alb-txt-ok'}" style="font-weight: 900; color: ${alertaGramos ? 'var(--accent-red)' : 'var(--accent-green)'}; margin-top: 2px; font-size: 12px;">
                    ${textoMaxDosis}
                </div>
                <div class="alb-txt-secundario" style="font-size: 10.5px; color: var(--text-muted);">Proyectado: <b>${metricas.gramos} g (${metricas.frascos} fcos)</b></div>
            </div>
            <div class="alb-card-item" style="background: rgba(255,255,255,0.05); padding: 7px 9px; border-radius: 6px; border-left: 3.5px solid ${alertaDias ? 'var(--accent-red)' : '#ff9800'};">
                <div class="alb-txt-secundario" style="font-size: 10px; color: var(--text-muted); font-weight: 800; text-transform: uppercase;">Duración Máxima</div>
                <div class="${alertaDias ? 'alb-txt-peligro' : ''}" style="font-weight: 900; color: ${alertaDias ? 'var(--accent-red)' : 'var(--text-main)'}; margin-top: 2px; font-size: 12px;">
                    ${proto.textoDuracion} ${alertaDias ? `(Actual: Día ${metricas.dias})` : ''}
                </div>
                <div class="alb-txt-secundario" style="font-size: 10.5px; color: var(--text-muted);">Regla: Lo que se cumpla primero</div>
            </div>
        </div>
        <div class="alb-txt-secundario" style="font-size: 11.5px; color: var(--text-muted); border-top: 1px dashed var(--glass-border); padding-top: 6px;">
            <b class="alb-subtitulo-guia" style="color: #ffab00;">Consideraciones Clínicas:</b> ${proto.consideraciones}
        </div>
    `;
};

// 5. Aplicar el estado visual en la grilla y preservar el estado RECHAZADO en el Panel de Control derecho
window.aplicarProtocoloAlbuminaEnGrilla = function (filaRecienEditada = null) {
    const filas = document.querySelectorAll("#grillaFila tr");
    filas.forEach(fila => {
        const inputs = fila.querySelectorAll("input");
        const medNombre = (inputs[0]?.value || "").trim();
        const posoTexto = (inputs[3]?.value || "").trim();
        if (!medNombre || !posoTexto) return;

        const medNorm = window.quitarTildes(medNombre.toLowerCase());
        if (!medNorm.includes("albumina")) return;

        const rowId = fila.dataset.row;
        const firmaAlb = `${rowId}|${medNombre.toLowerCase()}`;
        const celdaResultado = inputs[4];
        const contenedorAlerta = fila.querySelector(".mensaje-reaccion");
        const estadoAlb = window.evaluarEstadoProtocoloAlbumina(fila);

        if (estadoAlb.cumple) {
            window.sincronizarUnidadesDiaActivoAlbumina(fila, "LIBERAR");

            celdaResultado.classList.remove("alerta-interaccion", "alerta-sobredosis");
            celdaResultado.value = estadoAlb.etiquetaBoton;
            celdaResultado.style.color = "var(--accent-green)";
            celdaResultado.style.fontWeight = "900";
            celdaResultado.style.cursor = "pointer";
            celdaResultado.title = `${estadoAlb.motivo} (Clic para ver o editar protocolo de Albúmina)`;
            celdaResultado.onclick = () => window.abrirModalProtocoloAlbumina(fila, medNombre);
            if (contenedorAlerta) contenedorAlerta.style.display = "none";

            if (window.medicamentosPendientes[firmaAlb]) {
                window.medicamentosPendientes[firmaAlb].estado = "ACEPTADO";
            }
        } else {
            const esRechazado = (estadoAlb.codigo === "RECHAZADO_QF");
            const esLimiteCritico = (estadoAlb.codigo === "LIMITE_ALCANZADO" || esRechazado);

            window.sincronizarUnidadesDiaActivoAlbumina(fila, esRechazado ? "RECHAZADO" : "BLOQUEAR");

            celdaResultado.classList.remove("alerta-interaccion", "alerta-sobredosis");
            celdaResultado.classList.add(esLimiteCritico ? "alerta-sobredosis" : "alerta-interaccion");
            celdaResultado.value = estadoAlb.etiquetaBoton;
            celdaResultado.style.color = esLimiteCritico ? "var(--accent-red)" : "#ff9800";
            celdaResultado.style.fontWeight = "900";
            celdaResultado.style.cursor = "pointer";
            celdaResultado.title = `${estadoAlb.motivo} (Clic para resolver protocolo de Albúmina)`;
            celdaResultado.onclick = () => window.abrirModalProtocoloAlbumina(fila, medNombre);

            if (contenedorAlerta && estadoAlb.codigo === "LIMITE_ALCANZADO") {
                contenedorAlerta.innerHTML = `🚨 FUERA DE PROTOCOLO: Día ${estadoAlb.metricas.dias} (${estadoAlb.metricas.gramos} g). Requiere extensión Jefe Servicio.`;
                contenedorAlerta.style.background = "#d93025";
                contenedorAlerta.style.display = "block";
            } else if (contenedorAlerta && esRechazado) {
                contenedorAlerta.innerHTML = `❌ RECHAZADO: ${estadoAlb.motivo}`;
                contenedorAlerta.style.background = "#d93025";
                contenedorAlerta.style.display = "block";
            }

            if (!window.medicamentosPendientes[firmaAlb]) {
                window.medicamentosPendientes[firmaAlb] = {
                    rowId,
                    medicamento: medNombre.toLowerCase(),
                    tipo: "ALBUMINA",
                    esProtocoloAlbumina: true
                };
            }

            // Respetar el estado RECHAZADO para que en el Panel de Control derecho aparezca en ROJO con el botón RESOLVER activo
            if (esRechazado) {
                window.medicamentosPendientes[firmaAlb].estado = "RECHAZADO";
                window.medicamentosPendientes[firmaAlb].observacionQF = window.medicamentosPendientes[firmaAlb].observacionQF || "Sin autorización / Sin Receta SIDRA";
            } else {
                window.medicamentosPendientes[firmaAlb].estado = "PENDIENTE";
                window.medicamentosPendientes[firmaAlb].especialidad = estadoAlb.codigo === "LIMITE_ALCANZADO"
                    ? `🚨 LÍMITE SUPERADO (Día ${estadoAlb.metricas.dias} · ${estadoAlb.metricas.gramos}g)`
                    : `Validar Receta SIDRA (Día ${estadoAlb.metricas.dias})`;
            }

            if (!window.isCargandoPerfil && filaRecienEditada && filaRecienEditada === fila) {
                window.abrirModalProtocoloAlbumina(fila, medNombre);
            }
        }
    });
};

const _mostrarModalRestringidoOriginal = window.mostrarModalRestringido;
window.mostrarModalRestringido = function (firma) {
    const partes = (firma || "").split("|");
    const rowId = partes[0];
    const medKey = partes[1] || "";
    const data = window.medicamentosPendientes?.[firma];

    if (medKey.includes("albumina") || medKey.includes("albúmina") || data?.esProtocoloAlbumina || data?.tipo === "ALBUMINA") {
        const filaUI = document.querySelector(`#grillaFila tr[data-row="${rowId}"]`);
        if (filaUI) {
            const medNombreReal = filaUI.querySelectorAll("input")[0]?.value.trim() || data?.medicamento || "Albúmina Humana 20%";
            window.abrirModalProtocoloAlbumina(filaUI, medNombreReal);
            return;
        }
    }

    if (typeof _mostrarModalRestringidoOriginal === "function") {
        _mostrarModalRestringidoOriginal(firma);
    }
};

const _aplicarResolucionQFOriginal = window.aplicarResolucionQFEnCamaAbierta;
window.aplicarResolucionQFEnCamaAbierta = function (sol) {
    const medNorm = window.quitarTildes((sol.medicamento || "").toLowerCase());
    if (medNorm.includes("albumina")) {
        const firmaAlb = sol.firmaOriginal || `${sol.rowId}|${sol.medicamento.toLowerCase()}`;
        const colActiva = window.obtenerColumnaDiaActivaGrilla();
        const prev = window.medicamentosPendientes?.[firmaAlb] || window.autorizacionesPorFila?.[sol.rowId] || {};

        const actualizado = {
            ...prev,
            estado: sol.estado, // "ACEPTADO" o "RECHAZADO"
            rowId: sol.rowId,
            medicamento: sol.medicamento.toLowerCase(),
            tipo: "ALBUMINA",
            esProtocoloAlbumina: true,
            diagnosticoId: prev.diagnosticoId || "SHOCK_SEPTICO",
            diagnosticoNombre: prev.diagnosticoNombre || "Protocolo Albúmina",
            recetaSidra: sol.estado === "ACEPTADO" ? "SI" : "NO",
            colDiaAutorizado: colActiva,
            medico: sol.medicoAutorizador || prev.medico || "QF",
            medicoAutorizador: sol.medicoAutorizador || prev.medicoAutorizador || "QF",
            observacionQF: sol.observacionQF || (sol.estado === "RECHAZADO" ? "No autorizado por QF" : ""),
            extensionJefeAutorizada: sol.estado === "ACEPTADO" ? true : false,
            gramosAutorizadosExtension: 9999,
            diasAutorizadosExtension: 999
        };

        window.autorizacionesPorFila[sol.rowId] = actualizado;
        window.medicamentosPendientes[firmaAlb] = actualizado;

        let idCamaFallback = sol.idCamaDoc || ((document.getElementById("servicio")?.value || "sin") + "_" + (document.getElementById("cama")?.value || "sincama")).toLowerCase().replace(/\s+/g, '_');
        let llaveLocal = window.obtenerLlaveMaestraPaciente ? window.obtenerLlaveMaestraPaciente() : idCamaFallback;
        localStorage.setItem("pendientes_" + llaveLocal, JSON.stringify(window.medicamentosPendientes));
        localStorage.setItem("pendientes_" + idCamaFallback, JSON.stringify(window.medicamentosPendientes));

        window.aplicarProtocoloAlbuminaEnGrilla();
        window.actualizarSidebarPendientes();
        window.programarAutoguardado();
        return;
    }

    if (typeof _aplicarResolucionQFOriginal === "function") {
        _aplicarResolucionQFOriginal(sol);
    }
};

const _escanearRestringidosBase = window.escanearRestringidos;
window.escanearRestringidos = function (filaEditada = null) {
    const respaldoAlbumina = {};
    if (window.medicamentosPendientes) {
        for (let k in window.medicamentosPendientes) {
            if (k.includes("albumina") || k.includes("albúmina") || window.medicamentosPendientes[k]?.esProtocoloAlbumina || window.medicamentosPendientes[k]?.tipo === "ALBUMINA") {
                respaldoAlbumina[k] = window.medicamentosPendientes[k];
            }
        }
    }

    if (typeof _escanearRestringidosBase === "function") {
        try { _escanearRestringidosBase(filaEditada); } catch (e) { console.warn(e); }
    }

    document.querySelectorAll("#grillaFila tr").forEach(f => {
        const rId = f.dataset.row;
        const mTxt = (f.querySelectorAll("input")[0]?.value || "").trim().toLowerCase();
        if (mTxt.includes("albumina") || mTxt.includes("albúmina")) {
            const key = `${rId}|${mTxt}`;
            if (respaldoAlbumina[key]) {
                window.medicamentosPendientes[key] = respaldoAlbumina[key];
                window.autorizacionesPorFila[rId] = respaldoAlbumina[key];
            }
        }
    });

    window.aplicarProtocoloAlbuminaEnGrilla(filaEditada);
    window.actualizarSidebarPendientes();
};

document.getElementById("grillaFila")?.addEventListener("change", function (e) {
    const input = e.target;
    if (!input || input.tagName !== "INPUT") return;
    const fila = input.closest("tr");
    if (!fila) return;

    const inputs = fila.querySelectorAll("input");
    const medNombre = (inputs[0]?.value || "").trim();
    const posoTexto = (inputs[3]?.value || "").trim();
    if (!medNombre) return;

    const medNorm = window.quitarTildes(medNombre.toLowerCase());
    if (medNorm.includes("albumina") && posoTexto !== "") {
        setTimeout(() => {
            window.aplicarProtocoloAlbuminaEnGrilla(fila);
            window.actualizarSidebarPendientes();
        }, 60);
    }
});

window.abrirModalProtocoloAlbumina = function (fila, medNombre) {
    window.filaActivaModal = fila;
    window.autorizacionesPorFila = window.autorizacionesPorFila || {};
    const estadoAlb = window.evaluarEstadoProtocoloAlbumina(fila);

    const tituloPrincipal = document.getElementById("modal-titulo-principal");
    const iconoHeader = document.querySelector("#modal-overlay .modal-header .material-icons-round");

    if (tituloPrincipal) tituloPrincipal.innerText = "PROTOCOLO ALBÚMINA HUMANA";
    if (iconoHeader) {
        iconoHeader.textContent = (estadoAlb.codigo === "LIMITE_ALCANZADO" || estadoAlb.codigo === "RECHAZADO_QF") ? "report" : "verified_user";
        iconoHeader.style.color = (estadoAlb.codigo === "LIMITE_ALCANZADO" || estadoAlb.codigo === "RECHAZADO_QF") ? "var(--accent-red)" : "#ff9800";
    }

    window.renderizarPanelModalAlbumina(fila);

    const btnPendiente = document.getElementById("btn-dejar-pendiente");
    if (btnPendiente) btnPendiente.style.display = "none";

    const btnCerrar = document.querySelector("#modal-overlay .modal-actions .btn-entendido:last-child");
    if (btnCerrar) {
        btnCerrar.onclick = function () {
            window.resetearCerrarModal();
            window.aplicarProtocoloAlbuminaEnGrilla(null);
            window.actualizarSidebarPendientes();
            window.programarAutoguardado();
        };
    }

    const overlay = document.getElementById("modal-overlay");
    if (overlay) {
        overlay.style.display = "flex";
        void overlay.offsetHeight;
        overlay.classList.add("show");
    }

    const btnAceptar = document.getElementById("btn-aceptar-dosis");
    if (btnAceptar) {
        btnAceptar.onclick = async function () {
            const diagId = document.getElementById("alb-select-diagnostico")?.value || "SHOCK_SEPTICO";
            const otroTxt = (document.getElementById("alb-input-otro-diag")?.value || "").trim();
            const radioReceta = document.querySelector('input[name="albRecetaSidra"]:checked');
            const recetaVal = radioReceta ? radioReceta.value : "SI";

            const nombreMedAutoriza = (document.getElementById("modal-medNombre")?.value || "").trim();
            const rutMedAutoriza = (document.getElementById("modal-medRut")?.value || "").trim();

            if (diagId === "OTRO" && !otroTxt) {
                alert("⚠️ Por favor escriba el diagnóstico libre para la indicación fuera de protocolo.");
                return;
            }

            const metricasHoy = window.calcularMetricasAlbuminaFila(fila, true);
            const proto = window.CATALOGO_PROTOCOLO_ALBUMina[diagId] || window.CATALOGO_PROTOCOLO_ALBUMina["OTRO"];
            const excedeHoy = (proto.maxGramos !== null && metricasHoy.gramos > proto.maxGramos) ||
                              (proto.maxDias !== null && metricasHoy.dias > proto.maxDias);

            const chkExtension = document.getElementById("alb-chk-extension-jefe");
            if (recetaVal === "SI" && excedeHoy && chkExtension && !chkExtension.checked) {
                alert("🚨 TRATAMIENTO FUERA DE PROTOCOLO:\n\nEl paciente ya superó el límite de días o dosis máxima estipulada para este diagnóstico.\n\nPara liberar unidades adicionales debe marcar la casilla confirmando la Autorización por Jefe de Servicio (o elegir PENDIENTE / NO).");
                return;
            }

            if (recetaVal === "SI" && !nombreMedAutoriza) {
                alert("⚠️ Para liberar la entrega de Albúmina (Receta SIDRA: SÍ), ingrese el Nombre del Médico prescriptor / Jefe de Servicio.");
                return;
            }

            if (nombreMedAutoriza) {
                await window.guardarMedicoNuevoSiNoExiste(nombreMedAutoriza, rutMedAutoriza);
            }

            const rowId = fila.dataset.row;
            const colActivaHoy = window.obtenerColumnaDiaActivaGrilla();
            const nombreDiagFinal = diagId === "OTRO" ? otroTxt : proto.nombre;
            const firmaAlb = `${rowId}|${medNombre.toLowerCase()}`;
            const medicoFinal = nombreMedAutoriza ? nombreMedAutoriza.toUpperCase() : (recetaVal === "NO" ? "SIN RECETA SIDRA" : "PENDIENTE VISACIÓN QF");

            // Si marca "SI" -> ACEPTADO | Si marca "PENDIENTE" -> PENDIENTE | Si marca "NO" -> RECHAZADO (con botón RESOLVER en rojo)
            const estadoCalculado = (recetaVal === "SI") ? "ACEPTADO" : (recetaVal === "NO" ? "RECHAZADO" : "PENDIENTE");

            const datosRegistro = {
                estado: estadoCalculado,
                rowId,
                medicamento: medNombre.toLowerCase(),
                especialidad: `Albúmina (${nombreDiagFinal} · SIDRA: ${recetaVal} · Día ${metricasHoy.dias})`,
                medicos: [],
                tipo: "ALBUMINA",
                esProtocoloAlbumina: true,
                diagnosticoId: diagId,
                diagnosticoNombre: nombreDiagFinal,
                diagnosticoOtroTexto: otroTxt,
                recetaSidra: recetaVal,
                colDiaAutorizado: colActivaHoy,
                medico: medicoFinal,
                medicoAutorizador: `${medicoFinal} (${nombreDiagFinal}${excedeHoy ? ' · EXT. JEFE' : ''})`,
                observacionQF: estadoCalculado === "RECHAZADO" ? `Rechazado / Sin Receta SIDRA (${nombreDiagFinal})` : "",
                rut: rutMedAutoriza || "S/R",
                fecha: new Date().toLocaleDateString('es-CL'),
                extensionJefeAutorizada: (recetaVal === "SI" && excedeHoy) ? true : false,
                gramosAutorizadosExtension: (recetaVal === "SI" && excedeHoy) ? metricasHoy.gramos : (proto.maxGramos || 9999),
                diasAutorizadosExtension: (recetaVal === "SI" && excedeHoy) ? metricasHoy.dias : (proto.maxDias || 999)
            };

            window.autorizacionesPorFila[rowId] = datosRegistro;
            window.medicamentosPendientes[firmaAlb] = datosRegistro;

            let idCamaFallback = ((document.getElementById("servicio")?.value || "sin") + "_" + (document.getElementById("cama")?.value || "sincama")).toLowerCase().replace(/\s+/g, '_');
            let llaveLocal = window.obtenerLlaveMaestraPaciente ? window.obtenerLlaveMaestraPaciente() : idCamaFallback;
            localStorage.setItem("pendientes_" + llaveLocal, JSON.stringify(window.medicamentosPendientes));
            localStorage.setItem("pendientes_" + idCamaFallback, JSON.stringify(window.medicamentosPendientes));

            if (recetaVal === "PENDIENTE" && typeof window.enviarSolicitudVisacionQF === "function") {
                await window.enviarSolicitudVisacionQF(firmaAlb);
            } else if ((recetaVal === "SI" || recetaVal === "NO") && typeof window.limpiarSolicitudVisacionPorResolucionLocal === "function") {
                window.limpiarSolicitudVisacionPorResolucionLocal(rowId, medNombre);
            }

            window.resetearCerrarModal();
            window.aplicarProtocoloAlbuminaEnGrilla(null);
            window.actualizarSidebarPendientes();
            if (typeof window.programarAutoguardado === "function") window.programarAutoguardado();
        };
    }
};

// ============================================================================
// 21. PIZARRA DE INFO CLÍNICA EN TIEMPO REAL (EXCLUSIVO QUÍMICO FARMACÉUTICO)
// ============================================================================
window.avisosClinicosCache = [];

window.esUsuarioRolQF = function () {
    const sesion = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    return sesion && sesion.rol === "Químico Farmacéutico";
};

window.iniciarPizarraInfoClinicaTiempoReal = function () {
    const divListaAvisos = document.getElementById("lista-avisos");
    if (!divListaAvisos || !window.db) return;

    // 1. Inyectar botón "+ PUBLICAR QF" en la cabecera del panel INFO CLÍNICA
    const h3Cabecera = divListaAvisos.parentElement?.querySelector("h3");
    if (h3Cabecera && !document.getElementById("btn-gestionar-info-qf")) {
        h3Cabecera.style.justifyContent = "space-between";
        const spanTitulo = document.createElement("span");
        spanTitulo.style.cssText = "display:flex; align-items:center; gap:10px;";
        spanTitulo.innerHTML = `<span class="material-icons-round" style="background: rgba(64,196,255,0.1); padding: 8px; border-radius: 10px;">campaign</span> INFO CLÍNICA`;

        const btnGestionQF = document.createElement("button");
        btnGestionQF.id = "btn-gestionar-info-qf";
        btnGestionQF.type = "button";
        btnGestionQF.onclick = () => window.abrirModalGestionInfoClinicaQF();
        btnGestionQF.style.cssText = "display: none; background: rgba(0, 230, 118, 0.15); color: var(--accent-green); border: 1px solid var(--accent-green); border-radius: 8px; padding: 5px 10px; font-size: 10.5px; font-weight: 900; cursor: pointer; align-items: center; gap: 4px; transition: 0.2s;";
        btnGestionQF.innerHTML = `<span class="material-icons-round" style="font-size: 14px;">edit_note</span> PUBLICAR QF`;

        h3Cabecera.innerHTML = "";
        h3Cabecera.appendChild(spanTitulo);
        h3Cabecera.appendChild(btnGestionQF);
    }

    // 2. Agregar botón de Pizarra QF en la cabecera superior y desplazar suavemente .user-info-header para que NUNCA se superpongan
    const titleCell = document.querySelector(".header-cell.title-cell");
    if (titleCell && !document.getElementById("btnPizarraQFHeader")) {
        const btnHeaderQF = document.createElement("button");
        btnHeaderQF.id = "btnPizarraQFHeader";
        btnHeaderQF.className = "theme-toggle-btn";
        btnHeaderQF.style.cssText = "right: 195px; display: none;";
        btnHeaderQF.title = "Publicar Novedad en Info Clínica (Exclusivo QF)";
        btnHeaderQF.onclick = () => window.abrirModalGestionInfoClinicaQF();
        btnHeaderQF.innerHTML = `<span class="material-icons-round" style="color: var(--accent-blue);">campaign</span>`;
        titleCell.appendChild(btnHeaderQF);
    }

    window.actualizarVisibilidadBotonesInfoQF();

    // 3. Escuchar en tiempo real la colección config_maestra/pizarra_avisos
    onSnapshot(doc(window.db, "config_maestra", "pizarra_avisos"), (docSnap) => {
        if (docSnap.exists() && Array.isArray(docSnap.data().mensajes)) {
            window.avisosClinicosCache = docSnap.data().mensajes;
        } else {
            window.avisosClinicosCache = [];
        }
        window.renderizarTarjetasInfoClinica();
        window.renderizarListaModalInfoClinicaQF();
    });
};

window.actualizarVisibilidadBotonesInfoQF = function () {
    const esQF = window.esUsuarioRolQF();
    const puedeGestionarCatalogo = typeof window.tienePermisoGestionCatalogo === "function"
        ? window.tienePermisoGestionCatalogo()
        : esQF;

    const btnPortada = document.getElementById("btn-gestionar-info-qf");
    const btnHeader = document.getElementById("btnPizarraQFHeader");
    const btnCatalogo = document.getElementById("btnCatalogoMedsHeader");
    const userInfoHeader = document.querySelector(".user-info-header");
    const titleCell = document.querySelector(".header-cell.title-cell");

    if (btnPortada) btnPortada.style.display = esQF ? "inline-flex" : "none";
    if (btnHeader) {
        btnHeader.style.display = esQF ? "flex" : "none";
        btnHeader.style.setProperty("right", "195px", "important");
    }

    if (btnCatalogo) {
        btnCatalogo.style.display = puedeGestionarCatalogo ? "flex" : "none";
        // Si es QF va después de la Pizarra (240px); si eres tú como TENS ocupa el puesto de 195px
        btnCatalogo.style.setProperty("right", esQF ? "240px" : "195px", "important");
    }

    if (titleCell) {
        titleCell.classList.toggle("modo-cabecera-qf", esQF || puedeGestionarCatalogo);
    }

    if (userInfoHeader) {
        let margenDerecho = "195px";
        if (esQF && puedeGestionarCatalogo) margenDerecho = "290px";
        else if (esQF || puedeGestionarCatalogo) margenDerecho = "245px";
        userInfoHeader.style.setProperty("right", margenDerecho, "important");
    }
};

window.renderizarTarjetasInfoClinica = function () {
    const divAvisos = document.getElementById("lista-avisos");
    if (!divAvisos) return;

    const esQF = window.esUsuarioRolQF();
    const mensajes = window.avisosClinicosCache || [];

    if (mensajes.length === 0) {
        divAvisos.innerHTML = `
            <div style="color: var(--text-muted); font-size: 13px; text-align: center; margin-top: 30px; line-height: 1.6;">
                <span class="material-icons-round" style="font-size: 36px; display: block; margin-bottom: 8px; opacity: 0.35;">mark_chat_read</span>
                No hay avisos activos en Farmacia.
                ${esQF ? `<br><button type="button" onclick="window.abrirModalGestionInfoClinicaQF()" style="margin-top: 12px; background: rgba(64,196,255,0.12); color: var(--accent-blue); border: 1px dashed var(--accent-blue); border-radius: 8px; padding: 6px 12px; font-size: 11px; font-weight: 800; cursor: pointer;">+ Publicar primera novedad del turno</button>` : ""}
            </div>`;
        return;
    }

    divAvisos.innerHTML = mensajes.map((item, idx) => {
        const esObjeto = typeof item === "object" && item !== null;
        const textoRaw = esObjeto ? (item.texto || "") : String(item);
        const autor = esObjeto ? (item.autor || "QF Farmacia") : "";
        const fecha = esObjeto ? (item.fecha || "") : "";
        const nivel = esObjeto ? (item.nivel || "INFO") : (
            (textoRaw.includes("🚨") || textoRaw.includes("❌") || textoRaw.toLowerCase().includes("quiebre") || textoRaw.toLowerCase().includes("urgente"))
                ? "URGENTE"
                : (textoRaw.includes("⚠️") ? "IMPORTANTE" : "INFO")
        );

        let color = "var(--accent-blue)";
        let bg = "rgba(64,196,255,0.12)";
        let icon = "info";
        let etiqueta = "NOVEDAD DE TURNO";

        if (nivel === "URGENTE") {
            color = "var(--accent-red)";
            bg = "rgba(255,82,82,0.14)";
            icon = "report";
            etiqueta = "URGENTE / QUIEBRE";
        } else if (nivel === "IMPORTANTE") {
            color = "#d97706";
            bg = "rgba(255,152,0,0.14)";
            icon = "warning";
            etiqueta = "AVISO IMPORTANTE";
        }

        const textoLimpio = textoRaw.replace(/⚠️|❌|🚨|✅|💡/g, "").trim();

        return `
            <div style="background: var(--panel-bg); border: 1px solid var(--glass-border); border-left: 5px solid ${color}; padding: 12px 14px; border-radius: 12px; display: flex; gap: 12px; align-items: flex-start; box-shadow: 0 6px 16px rgba(0,0,0,0.12); position: relative;">
                <span class="material-icons-round" style="color: ${color}; font-size: 22px; background: ${bg}; padding: 6px; border-radius: 8px;">${icon}</span>
                <div style="flex: 1; min-width: 0;">
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px;">
                        <span style="font-size: 10px; font-weight: 900; color: ${color}; text-transform: uppercase; letter-spacing: 0.5px;">${etiqueta}</span>
                        ${esQF ? `<button type="button" onclick="window.eliminarAvisoInfoClinicaQF(${idx})" title="Eliminar este aviso" style="background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 0; font-size: 15px; line-height: 1;">×</button>` : ""}
                    </div>
                    <div style="font-size: 12.5px; color: var(--text-main); line-height: 1.45; font-weight: 600; word-wrap: break-word;">${textoLimpio}</div>
                    ${(autor || fecha) ? `<div style="font-size: 10px; color: var(--text-muted); margin-top: 6px; font-weight: 700;">👨‍⚕️ QF ${autor} ${fecha ? `· ${fecha}` : ""}</div>` : ""}
                </div>
            </div>
        `;
    }).join("");
};

window.abrirModalGestionInfoClinicaQF = function () {
    if (!window.esUsuarioRolQF()) {
        alert("🔒 ACCESO EXCLUSIVO\n\nSolo los profesionales con rol Químico Farmacéutico pueden publicar o modificar las novedades de Info Clínica.");
        return;
    }

    let modal = document.getElementById("modal-info-clinica-qf");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-info-clinica-qf";
        modal.className = "modal-overlay";
        modal.style.cssText = "z-index: 99999999; display: none;";
        modal.innerHTML = `
            <div class="modal-container" style="width: 650px; max-width: 95vw; max-height: 90vh; display: flex; flex-direction: column;">
                <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span class="material-icons-round icon" style="color: var(--accent-blue); font-size: 36px; background: rgba(64,196,255,0.12); padding: 10px; border-radius: 50%;">campaign</span>
                        <div>
                            <div style="font-size: 18px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">
                                PIZARRA DE NOVEDADES CLÍNICAS (QF)
                            </div>
                            <div style="color: var(--text-muted); font-size: 12px; margin-top: 2px;">
                                Publique quiebres de stock, cambios de protocolo o avisos de turno visibles para todo el hospital.
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="window.cerrarModalGestionInfoClinicaQF()" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 34px; height: 34px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>

                <div class="qf-form-box" style="background: rgba(0,0,0,0.18); border: 1px solid var(--glass-border); border-radius: 12px; padding: 14px; margin-top: 12px;">
                    <label class="qf-lbl-paso" style="font-size: 11px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 6px;">
                        1. Nivel de Prioridad del Aviso:
                    </label>
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px;">
                        <label class="qf-radio-info" style="cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 8px; border-radius: 8px; border: 1.5px solid var(--accent-blue); background: rgba(64,196,255,0.12); color: var(--accent-blue); font-size: 11.5px; font-weight: 900;">
                            <input type="radio" name="qfNivelAviso" value="INFO" checked> 💡 INFORMATIVO
                        </label>
                        <label class="qf-radio-imp" style="cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 8px; border-radius: 8px; border: 1.5px solid #ff9800; background: rgba(255,152,0,0.12); color: #ffab00; font-size: 11.5px; font-weight: 900;">
                            <input type="radio" name="qfNivelAviso" value="IMPORTANTE"> ⚠️ IMPORTANTE
                        </label>
                        <label class="qf-radio-urg" style="cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 8px; border-radius: 8px; border: 1.5px solid var(--accent-red); background: rgba(255,82,82,0.12); color: var(--accent-red); font-size: 11.5px; font-weight: 900;">
                            <input type="radio" name="qfNivelAviso" value="URGENTE"> 🚨 URGENTE / QUIEBRE
                        </label>
                    </div>

                    <label class="qf-lbl-paso" style="font-size: 11px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 6px;">
                        2. Mensaje para el Equipo de Farmacia y Servicios:
                    </label>
                    <textarea id="qf-input-nuevo-aviso" class="login-input" rows="3" placeholder="Ej: Quiebre temporal de Meropenem 1g, reemplazar según pauta PROA..." style="width: 100%; margin: 0; padding: 10px; font-size: 13px; resize: vertical; font-family: inherit;"></textarea>

                    <button type="button" onclick="window.publicarNuevoAvisoInfoClinicaQF()" style="width: 100%; margin-top: 10px; padding: 10px; border-radius: 10px; border: none; background: linear-gradient(135deg, #00e676, #00c853); color: #000; font-weight: 900; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                        <span class="material-icons-round" style="font-size: 18px;">send</span>
                        PUBLICAR AVISO EN PIZARRA CLÍNICA
                    </button>
                </div>

                <div style="font-size: 11px; font-weight: 900; color: var(--text-muted); text-transform: uppercase; margin-top: 14px; margin-bottom: 6px;">
                    Avisos Activos Actualmente:
                </div>
                <div id="qf-lista-avisos-modal" style="flex: 1; overflow-y: auto; max-height: 220px; display: flex; flex-direction: column; gap: 8px; padding-right: 4px;"></div>

                <div class="modal-actions" style="margin-top: 14px;">
                    <button type="button" class="btn-entendido" style="width: 100%;" onclick="window.cerrarModalGestionInfoClinicaQF()">CERRAR PIZARRA</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    window.renderizarListaModalInfoClinicaQF();
    modal.style.display = "flex";
    setTimeout(() => {
        modal.classList.add("show");
        document.getElementById("qf-input-nuevo-aviso")?.focus();
    }, 15);
};

window.cerrarModalGestionInfoClinicaQF = function () {
    const modal = document.getElementById("modal-info-clinica-qf");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 250);
};

window.renderizarListaModalInfoClinicaQF = function () {
    const cont = document.getElementById("qf-lista-avisos-modal");
    if (!cont) return;

    const mensajes = window.avisosClinicosCache || [];
    if (mensajes.length === 0) {
        cont.innerHTML = `<div style="text-align:center; padding:18px; color:var(--text-muted); font-size:12px;">No hay avisos publicados.</div>`;
        return;
    }

    cont.innerHTML = mensajes.map((item, idx) => {
        const esObjeto = typeof item === "object" && item !== null;
        const texto = esObjeto ? item.texto : String(item);
        const autor = esObjeto ? (item.autor || "QF") : "QF";
        const fecha = esObjeto ? (item.fecha || "") : "";
        return `
            <div class="qf-item-aviso" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; background: rgba(255,255,255,0.04); border: 1px solid var(--glass-border); padding: 8px 12px; border-radius: 8px; font-size: 12px;">
                <div style="flex: 1;">
                    <div style="font-weight: 700; color: var(--text-main);">${texto}</div>
                    <div style="font-size: 10px; color: var(--text-muted); margin-top: 2px;">Por: QF ${autor} ${fecha ? `· ${fecha}` : ""}</div>
                </div>
                <button type="button" onclick="window.eliminarAvisoInfoClinicaQF(${idx})" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: 1px solid rgba(255,82,82,0.3); border-radius: 6px; padding: 5px 10px; font-size: 11px; font-weight: 800; cursor: pointer;">
                    BORRAR
                </button>
            </div>
        `;
    }).join("");
};

window.publicarNuevoAvisoInfoClinicaQF = async function () {
    if (!window.esUsuarioRolQF()) return;
    const inp = document.getElementById("qf-input-nuevo-aviso");
    const texto = (inp?.value || "").trim();
    if (!texto) {
        alert("⚠️ Escriba el contenido del aviso antes de publicar.");
        return;
    }

    const radioNivel = document.querySelector('input[name="qfNivelAviso"]:checked');
    const nivel = radioNivel ? radioNivel.value : "INFO";
    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const ahora = new Date();
    const fechaStr = `${ahora.toLocaleDateString('es-CL')} ${ahora.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`;

    const nuevoAviso = {
        texto,
        nivel,
        autor: usuario.nombre || "Químico Farmacéutico",
        fecha: fechaStr,
        timestamp: Date.now()
    };

    const nuevaLista = [nuevoAviso, ...(window.avisosClinicosCache || [])];

    try {
        await setDoc(doc(window.db, "config_maestra", "pizarra_avisos"), { mensajes: nuevaLista }, { merge: true });
        if (inp) inp.value = "";
        window.mostrarToastFarmacia("El aviso ya está visible en Info Clínica para todo el equipo.", "📢 Novedad Publicada");
    } catch (e) {
        alert("❌ Error al publicar aviso en Firestore: " + e.message);
    }
};

window.eliminarAvisoInfoClinicaQF = async function (indice) {
    if (!window.esUsuarioRolQF()) return;
    const nuevaLista = (window.avisosClinicosCache || []).filter((_, idx) => idx !== indice);
    try {
        await setDoc(doc(window.db, "config_maestra", "pizarra_avisos"), { mensajes: nuevaLista }, { merge: true });
    } catch (e) {
        alert("❌ Error al eliminar aviso: " + e.message);
    }
};

const _intentarLoginOriginalQF = window.intentarLogin;
window.intentarLogin = async function () {
    await _intentarLoginOriginalQF();
    window.actualizarVisibilidadBotonesInfoQF();
    window.renderizarTarjetasInfoClinica();
};

const _comenzarTurnoWebOriginalQF = window.comenzarTurnoWeb;
window.comenzarTurnoWeb = function () {
    _comenzarTurnoWebOriginalQF();
    window.actualizarVisibilidadBotonesInfoQF();
};

setTimeout(() => {
    window.iniciarPizarraInfoClinicaTiempoReal();
}, 600);

// ============================================================================
// 22. ESTABILIZADOR DEFINITIVO DE SCROLL VERTICAL AL CAMBIAR DE CAMA O SERVICIO
// ============================================================================
window.forzarScrollGrillaArriba = function () {
    if (document.activeElement && document.activeElement.tagName === "INPUT") {
        document.activeElement.blur();
    }

    const resetearInstantaneo = () => {
        const contenedores = document.querySelectorAll(
            ".med-grid-scroll-wrapper, #contenedor-scroll-grilla, .main-content"
        );
        contenedores.forEach(el => {
            el.style.scrollBehavior = "auto";
            el.scrollTop = 0;
            el.scrollLeft = 0;
        });

        const tabla = document.querySelector("table.med-grid");
        if (tabla) {
            let nodo = tabla.parentElement;
            while (nodo && nodo !== document.body) {
                if (nodo.scrollTop > 0) {
                    nodo.style.scrollBehavior = "auto";
                    nodo.scrollTop = 0;
                }
                nodo = nodo.parentElement;
            }
        }
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };

    resetearInstantaneo();
    requestAnimationFrame(resetearInstantaneo);
    setTimeout(resetearInstantaneo, 40);
    setTimeout(resetearInstantaneo, 220);
    setTimeout(resetearInstantaneo, 420);
};

const _limpiarFormularioBaseScroll = window.limpiarFormularioPerfil;
window.limpiarFormularioPerfil = function () {
    if (typeof _limpiarFormularioBaseScroll === "function") {
        _limpiarFormularioBaseScroll();
    }
    window.forzarScrollGrillaArriba();
};

const _cambiarCamaNavBaseScroll = window.cambiarCamaNavegacion;
window.cambiarCamaNavegacion = function (direccion) {
    window.forzarScrollGrillaArriba();
    if (typeof _cambiarCamaNavBaseScroll === "function") {
        _cambiarCamaNavBaseScroll(direccion);
    }
};

const _cargarTratamientoBaseScroll = window.cargarTratamientoPacienteCama;
window.cargarTratamientoPacienteCama = async function () {
    window.forzarScrollGrillaArriba();
    if (typeof _cargarTratamientoBaseScroll === "function") {
        await _cargarTratamientoBaseScroll();
    }
    window.forzarScrollGrillaArriba();
};

document.getElementById("cama")?.addEventListener("change", () => window.forzarScrollGrillaArriba());
document.getElementById("servicio")?.addEventListener("change", () => window.forzarScrollGrillaArriba());

// ============================================================================
// 23. MOTOR DE TUTORIAL INTERACTIVO (CON RESPALDO AUTOMÁTICO DE RED)
// ============================================================================
window.asegurarLibreriaTutorial = function () {
    return new Promise((resolve) => {
        const obtenerConstructor = () => window.driver?.js?.driver || window.driver?.driver || (typeof window.driver === "function" ? window.driver : null);
        if (obtenerConstructor()) {
            resolve(obtenerConstructor());
            return;
        }

        if (!document.getElementById("css-driver-fallback")) {
            const link = document.createElement("link");
            link.id = "css-driver-fallback";
            link.rel = "stylesheet";
            link.href = "https://unpkg.com/driver.js@1.3.1/dist/driver.css";
            document.head.appendChild(link);
        }

        const script = document.createElement("script");
        script.src = "https://unpkg.com/driver.js@1.3.1/dist/driver.js.iife.js";
        script.onload = () => resolve(obtenerConstructor());
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
    });
};

window.iniciarTutorialFarmaPerfil = async function () {
    const driverFunc = await window.asegurarLibreriaTutorial();

    if (!driverFunc) {
        alert("⚠️ No se pudo descargar el módulo del tutorial. Verifique su conexión a internet.");
        return;
    }

    if (typeof window.forzarScrollGrillaArriba === "function") {
        window.forzarScrollGrillaArriba();
    }

    const tour = driverFunc({
        showProgress: true,
        animate: true,
        smoothScroll: true,
        allowClose: true,
        stagePadding: 6,
        stageRadius: 10,
        doneBtnText: "¡Entendido!",
        closeBtnText: "Cerrar",
        nextBtnText: "Siguiente ▶",
        prevBtnText: "◀ Atrás",
        popoverClass: "driverjs-theme-farmaperfil",
        steps: [
            {
                element: ".header-grid",
                popover: {
                    title: "👋 ¡Bienvenido a FarmaPerfil v4.0!",
                    description: "Este recorrido interactivo te mostrará paso a paso cómo gestionar el perfil farmacológico, validar alertas clínicas y despachar medicamentos.",
                    side: "bottom",
                    align: "center"
                }
            },
            {
                element: "#servicio",
                popover: {
                    title: "1. Selección de Servicio Clínico",
                    description: "Elige aquí el servicio donde estás trabajando (ej. UCI, Medicina, Cirugía). Al cambiarlo se actualizará automáticamente la lista de camas.",
                    side: "bottom",
                    align: "start"
                }
            },
            {
                element: "#cama",
                popover: {
                    title: "2. Navegación por Camas",
                    description: "Selecciona una cama de la lista o usa las flechas <b>◀</b> y <b>▶</b> para avanzar rápidamente al siguiente paciente sincronizado en la nube.",
                    side: "bottom",
                    align: "center"
                }
            },
            {
                element: ".patient-grid",
                popover: {
                    title: "3. Ficha Clínica del Paciente",
                    description: "Registra el Nombre, N° de Ficha, RUT, Edad, Diagnóstico y <b>Peso (kg)</b>. El Peso recalcula automáticamente las infusiones en mcg/kg/h (como Dexmedetomidina).",
                    side: "bottom",
                    align: "center"
                }
            },
            {
                element: ".alergia-cell",
                popover: {
                    title: "4. Escáner de Alergias y Familias",
                    description: "Si anotas una alergia (ej. <i>Penicilina, AINEs</i>), el sistema bloqueará automáticamente cualquier medicamento de esa familia que intentes digitar.",
                    side: "bottom",
                    align: "end"
                }
            },
            {
                element: ".med-grid thead tr:nth-child(2) th:nth-child(1)",
                popover: {
                    title: "5. Ingreso Inteligente de Fármacos",
                    description: "Escribe el nombre del medicamento en cualquier fila. Al seleccionarlo del catálogo, la <b>Vía</b> se completará sola y el cursor saltará directo a la <b>Dosis</b>.",
                    side: "bottom",
                    align: "start"
                }
            },
            {
                element: ".med-grid thead tr:nth-child(1) th:nth-child(2)",
                popover: {
                    title: "6. Días y Horas de Despacho",
                    description: "Ajusta por cuántos días despacharás (ej. fin de semana) o selecciona fracciones de horas (12h, 8h, 6h) para turnos de urgencia/noche.",
                    side: "bottom",
                    align: "center"
                }
            },
            {
                element: ".med-grid thead tr:nth-child(2) th:nth-child(6)",
                popover: {
                    title: "7. Iniciar Día y Conciliación (Botón ▶)",
                    description: "Presiona el botón verde <b>▶</b> en la columna de hoy para estampar la fecha. Desde el Día 2 en adelante, se abrirá el asistente de conciliación para arrastrar el tratamiento.",
                    side: "bottom",
                    align: "center"
                }
            },
            {
                element: ".sidebar",
                popover: {
                    title: "8. Panel de Control: Multidosis y Tránsito",
                    description: "Aquí monitoreas en tiempo real cuántos días duran los inhaladores, jarabes o insulinas (<b>T</b> = Tiene saldo), las visaciones pendientes de QF y los pacientes en tránsito.",
                    side: "left",
                    align: "start"
                }
            },
            {
                element: ".btn-gestion-cama",
                popover: {
                    title: "9. Traslados, Egresos y Limpieza",
                    description: "Desde este botón puedes trasladar al paciente de cama (o intercambiar camas si está ocupada), enviarlo a tránsito, archivar su alta o limpiar la grilla.",
                    side: "top",
                    align: "start"
                }
            },
            {
                element: "#btnCalculadora",
                popover: {
                    title: "10. Calculadora Clínica Integrada",
                    description: "Haz clic aquí para calcular bombas de infusión (ml/h y gamas), dosis pediátricas en gotas/mL, Clearance Renal (Cockcroft-Gault) y esquemas de Prednisona.",
                    side: "top",
                    align: "end"
                }
            }
        ]
    });

    tour.drive();
};

// ============================================================================
// 24. GESTOR DE CATÁLOGO DE MEDICAMENTOS (EXCLUSIVO QF Y ADMINISTRADOR)
// ============================================================================
window.medicamentoCatalogoEnEdicion = null;

window.tienePermisoGestionCatalogo = function () {
    const sesion = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const nombreSesion = (sesion.nombre || document.getElementById("displayUserName")?.textContent || "").trim();
    const rolSesion = (sesion.rol || document.getElementById("displayUserRole")?.textContent || "").trim();

    const rolNorm = window.quitarTildes(rolSesion.toLowerCase());
    const nombreNorm = window.quitarTildes(nombreSesion.toUpperCase()).replace(/\s+/g, " ");

    const esQF = rolNorm.includes("quimico");
    const esFrancisco = nombreNorm.includes("FRANCISCO") && nombreNorm.includes("BARRA");
    const tieneFlagAdmin = sesion.adminCatalogo === true;

    return esQF || esFrancisco || tieneFlagAdmin;
};

window.iniciarBotonCatalogoMedicamentos = function () {
    const titleCell = document.querySelector(".header-cell.title-cell");
    if (!titleCell) return;

    let btnCat = document.getElementById("btnCatalogoMedsHeader");
    if (!btnCat) {
        btnCat = document.createElement("button");
        btnCat.id = "btnCatalogoMedsHeader";
        btnCat.className = "theme-toggle-btn";
        btnCat.style.cssText = "right: 195px; display: none;";
        btnCat.title = "Agregar o Editar Medicamentos del Arsenal (QF / Admin)";
        btnCat.onclick = () => window.abrirModalGestionCatalogoMeds();
        btnCat.innerHTML = `<span class="material-icons-round" style="color: var(--accent-green);">medication</span>`;
        titleCell.appendChild(btnCat);
    }

    const esQF = typeof window.esUsuarioRolQF === "function" ? window.esUsuarioRolQF() : false;
    const puedeGestionar = window.tienePermisoGestionCatalogo();

    btnCat.style.display = puedeGestionar ? "flex" : "none";
    btnCat.style.setProperty("right", esQF ? "240px" : "195px", "important");

    const userInfoHeader = document.querySelector(".user-info-header");
    titleCell.classList.toggle("modo-cabecera-qf", esQF || puedeGestionar);
    if (userInfoHeader) {
        let margenDerecho = "195px";
        if (esQF && puedeGestionar) margenDerecho = "290px";
        else if (esQF || puedeGestionar) margenDerecho = "245px";
        userInfoHeader.style.setProperty("right", margenDerecho, "important");
    }
};

// Enganche automático para que se actualice al iniciar sesión o comenzar turno aunque no se edite la Sección 21
if (typeof window.actualizarVisibilidadBotonesInfoQF === "function" && !window._wrapVisibilidadCatalogo) {
    window._wrapVisibilidadCatalogo = true;
    const _origVisQF = window.actualizarVisibilidadBotonesInfoQF;
    window.actualizarVisibilidadBotonesInfoQF = function () {
        _origVisQF();
        window.iniciarBotonCatalogoMedicamentos();
    };
}

window.abrirModalGestionCatalogoMeds = function () {
    if (!window.tienePermisoGestionCatalogo()) {
        alert("🔒 ACCESO RESTRINGIDO\n\nSolo los Químicos Farmacéuticos y el Administrador pueden agregar o modificar medicamentos en el arsenal.");
        return;
    }

    let modal = document.getElementById("modal-catalogo-medicamentos");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-catalogo-medicamentos";
        modal.className = "modal-overlay";
        modal.style.cssText = "z-index: 99999999; display: none;";
        modal.innerHTML = `
            <div class="modal-container" style="width: 740px; max-width: 96vw; max-height: 92vh; display: flex; flex-direction: column;">
                <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span class="material-icons-round icon" style="color: var(--accent-green); font-size: 36px; background: rgba(0,230,118,0.12); padding: 10px; border-radius: 50%;">medication</span>
                        <div>
                            <div style="font-size: 18px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">
                                GESTOR DE ARSENAL Y CATÁLOGO CDSS
                            </div>
                            <div style="color: var(--text-muted); font-size: 12px; margin-top: 2px;">
                                Sincroniza automáticamente <b>catalogo_cdss</b> y <b>listas_desplegables</b> en Firebase.
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="window.cerrarModalGestionCatalogoMeds()" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 34px; height: 34px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>

                <!-- Formulario de alta / edición -->
                <div class="cat-form-box" style="background: rgba(0,0,0,0.18); border: 1px solid var(--glass-border); border-radius: 12px; padding: 14px; margin-top: 10px; display: flex; flex-direction: column; gap: 10px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span id="cat-titulo-modo" style="font-size: 11px; font-weight: 900; color: var(--accent-green); text-transform: uppercase; letter-spacing: 0.5px;">
                            ➕ NUEVO MEDICAMENTO
                        </span>
                        <button type="button" id="cat-btn-cancelar-edicion" onclick="window.limpiarFormularioCatalogoMeds()" style="display: none; background: rgba(255,152,0,0.15); color: #ff9800; border: 1px solid #ff9800; border-radius: 6px; padding: 3px 8px; font-size: 10.5px; font-weight: 800; cursor: pointer;">
                            Cancelar edición
                        </button>
                    </div>

                    <div style="display: grid; grid-template-columns: 2fr 0.9fr 1fr; gap: 10px;">
                        <div>
                            <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                                Medicamento y Concentración *
                            </label>
                            <input type="text" id="cat-med-nombre" class="login-input" placeholder="Ej: Nimodipino 30 mg" autocomplete="off" style="margin: 0; padding: 8px 10px; font-size: 13px; text-align: left;" oninput="window.verificarDuplicadoCatalogoEnVivo()">
                        </div>
                        <div>
                            <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                                Vía por Defecto *
                            </label>
                            <input type="text" id="cat-med-via" list="cat-lista-vias" class="login-input" placeholder="Ej: O, EV, SC" autocomplete="off" style="margin: 0; padding: 8px 10px; font-size: 13px; text-transform: uppercase;">
                            <datalist id="cat-lista-vias"></datalist>
                        </div>
                        <div>
                            <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                                Dosis Máx / Día
                            </label>
                            <input type="text" id="cat-med-max" class="login-input" placeholder="Ej: 360 (o vacío)" autocomplete="off" style="margin: 0; padding: 8px 10px; font-size: 13px;">
                        </div>
                    </div>

                    <div id="cat-aviso-duplicado" style="display: none; font-size: 11.5px; font-weight: 800; color: #ff9800; background: rgba(255,152,0,0.12); border: 1px solid rgba(255,152,0,0.4); padding: 6px 10px; border-radius: 8px;"></div>

                    <div style="display: grid; grid-template-columns: 1fr 1.6fr; gap: 10px;">
                        <div>
                            <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                                Categoría Farmacológica
                            </label>
                            <input type="text" id="cat-med-categoria" list="cat-lista-categorias" class="login-input" placeholder="Ej: Bloqueador Canales Calcio" autocomplete="off" style="margin: 0; padding: 8px 10px; font-size: 12.5px; text-align: left;">
                            <datalist id="cat-lista-categorias"></datalist>
                        </div>
                        <div>
                            <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                                Alerta Clínica por Sobredosis (CDSS)
                            </label>
                            <input type="text" id="cat-med-alerta" class="login-input" placeholder="Ej: Riesgo de hipotensión severa y bradicardia..." autocomplete="off" style="margin: 0; padding: 8px 10px; font-size: 12.5px; text-align: left;">
                        </div>
                    </div>

                    <button type="button" id="cat-btn-guardar" onclick="window.guardarMedicamentoEnCatalogo()" style="width: 100%; padding: 10px; border-radius: 10px; border: none; background: linear-gradient(135deg, #00e676, #00c853); color: #000; font-weight: 900; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                        <span class="material-icons-round" style="font-size: 18px;">cloud_upload</span>
                        GUARDAR MEDICAMENTO EN FIREBASE
                    </button>
                </div>

                <!-- Buscador del catálogo actual -->
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 10px;">
                    <input type="text" id="cat-buscar-existente" class="login-input" placeholder="🔍 Buscar en el arsenal actual para revisar o editar..." oninput="window.renderizarListaCatalogoModal()" style="margin: 0; padding: 7px 12px; font-size: 12.5px; text-align: left; flex: 1;">
                    <span id="cat-contador-total" style="font-size: 11px; font-weight: 800; color: var(--text-muted); white-space: nowrap;"></span>
                </div>

                <div id="cat-lista-existentes" style="flex: 1; overflow-y: auto; max-height: 230px; margin-top: 8px; display: flex; flex-direction: column; gap: 6px; padding-right: 4px;"></div>

                <div class="modal-actions" style="margin-top: 10px;">
                    <button type="button" class="btn-entendido" style="width: 100%;" onclick="window.cerrarModalGestionCatalogoMeds()">CERRAR GESTOR</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    // Poblar sugerencias de Vías y Categorías existentes
    const dlVias = document.getElementById("cat-lista-vias");
    const viasBase = (window.datosGlobales?.vias?.length > 0)
        ? window.datosGlobales.vias
        : ["O", "EV", "SC", "IM", "INH", "TOP", "OFT", "SL", "R", "SNG"];
    if (dlVias) {
        dlVias.innerHTML = viasBase.map(v => `<option value="${v}">`).join("");
    }

    const dlCats = document.getElementById("cat-lista-categorias");
    if (dlCats && Array.isArray(window.datosGlobales?.catalogo)) {
        const catsUnicas = Array.from(new Set(
            window.datosGlobales.catalogo.map(f => (f.categoria || "").trim()).filter(Boolean)
        )).sort((a, b) => a.localeCompare(b, "es"));
        dlCats.innerHTML = catsUnicas.map(c => `<option value="${c}">`).join("");
    }

    window.limpiarFormularioCatalogoMeds();
    window.renderizarListaCatalogoModal();

    modal.style.display = "flex";
    setTimeout(() => {
        modal.classList.add("show");
        document.getElementById("cat-med-nombre")?.focus();
    }, 15);
};

window.cerrarModalGestionCatalogoMeds = function () {
    const modal = document.getElementById("modal-catalogo-medicamentos");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 250);
};

window.limpiarFormularioCatalogoMeds = function () {
    window.medicamentoCatalogoEnEdicion = null;
    ["cat-med-nombre", "cat-med-via", "cat-med-max", "cat-med-categoria", "cat-med-alerta"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });
    const titulo = document.getElementById("cat-titulo-modo");
    const btnCancel = document.getElementById("cat-btn-cancelar-edicion");
    const btnGuardar = document.getElementById("cat-btn-guardar");
    const avisoDup = document.getElementById("cat-aviso-duplicado");

    if (titulo) {
        titulo.textContent = "➕ NUEVO MEDICAMENTO";
        titulo.style.color = "var(--accent-green)";
    }
    if (btnCancel) btnCancel.style.display = "none";
    if (btnGuardar) btnGuardar.innerHTML = `<span class="material-icons-round" style="font-size: 18px;">cloud_upload</span> GUARDAR MEDICAMENTO EN FIREBASE`;
    if (avisoDup) avisoDup.style.display = "none";
};

window.normalizarClaveCatalogo = function (texto) {
    return window.quitarTildes((texto || "").toLowerCase()).replace(/\s+/g, "");
};

window.verificarDuplicadoCatalogoEnVivo = function () {
    const inp = document.getElementById("cat-med-nombre");
    const aviso = document.getElementById("cat-aviso-duplicado");
    if (!inp || !aviso) return;

    const claveNueva = window.normalizarClaveCatalogo(inp.value);
    if (!claveNueva || claveNueva.length < 3) {
        aviso.style.display = "none";
        return;
    }

    const claveEditando = window.medicamentoCatalogoEnEdicion
        ? window.normalizarClaveCatalogo(window.medicamentoCatalogoEnEdicion)
        : "";

    const existente = (window.datosGlobales?.catalogo || []).find(f => {
        const k = window.normalizarClaveCatalogo(f.medicamento);
        return k === claveNueva && k !== claveEditando;
    });

    if (existente) {
        aviso.style.display = "block";
        aviso.innerHTML = `⚠️ Ya existe un medicamento equivalente en el arsenal: <b>${existente.medicamento}</b> (Vía: ${existente.viaPorDefecto || "-"}). Si deseas modificarlo, búscalo abajo y presiona <b>Editar</b>.`;
    } else {
        aviso.style.display = "none";
    }
};

window.cargarMedicamentoParaEditar = function (nombreCodificado) {
    const nombreBuscado = decodeURIComponent(nombreCodificado);
    const item = (window.datosGlobales?.catalogo || []).find(f => f.medicamento === nombreBuscado);
    if (!item) return;

    window.medicamentoCatalogoEnEdicion = item.medicamento;
    document.getElementById("cat-med-nombre").value = item.medicamento || "";
    document.getElementById("cat-med-via").value = item.viaPorDefecto || "";
    document.getElementById("cat-med-max").value = item.dosisMaxima || "";
    document.getElementById("cat-med-categoria").value = item.categoria || "";
    document.getElementById("cat-med-alerta").value = item.alertaSobredosis || "";

    const titulo = document.getElementById("cat-titulo-modo");
    const btnCancel = document.getElementById("cat-btn-cancelar-edicion");
    const btnGuardar = document.getElementById("cat-btn-guardar");

    if (titulo) {
        titulo.textContent = `✏️ EDITANDO: ${item.medicamento.toUpperCase()}`;
        titulo.style.color = "#ff9800";
    }
    if (btnCancel) btnCancel.style.display = "inline-block";
    if (btnGuardar) btnGuardar.innerHTML = `<span class="material-icons-round" style="font-size: 18px;">save</span> ACTUALIZAR MEDICAMENTO EN FIREBASE`;
    document.getElementById("cat-aviso-duplicado").style.display = "none";
    document.getElementById("cat-med-nombre").focus();
};

window.renderizarListaCatalogoModal = function () {
    const cont = document.getElementById("cat-lista-existentes");
    const contador = document.getElementById("cat-contador-total");
    if (!cont) return;

    const filtro = window.quitarTildes((document.getElementById("cat-buscar-existente")?.value || "").trim().toLowerCase());
    const catalogo = Array.isArray(window.datosGlobales?.catalogo) ? window.datosGlobales.catalogo : [];

    const filtrados = catalogo.filter(f => {
        if (!filtro) return true;
        return window.quitarTildes((f.medicamento || "").toLowerCase()).includes(filtro) ||
               window.quitarTildes((f.categoria || "").toLowerCase()).includes(filtro);
    });

    if (contador) contador.textContent = `${filtrados.length} de ${catalogo.length} fármacos`;

    if (filtrados.length === 0) {
        cont.innerHTML = `<div style="text-align:center; padding:18px; color:var(--text-muted); font-size:12px;">No se encontraron medicamentos con ese criterio.</div>`;
        return;
    }

    cont.innerHTML = filtrados.slice(0, 60).map(item => {
        const encNombre = encodeURIComponent(item.medicamento || "");
        return `
            <div class="cat-item-fila" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; background: rgba(255,255,255,0.04); border: 1px solid var(--glass-border); padding: 8px 12px; border-radius: 8px; font-size: 12px;">
                <div style="flex: 1; min-width: 0;">
                    <div style="font-weight: 800; color: var(--text-main);">
                        ${item.medicamento}
                        <span style="margin-left: 6px; font-size: 10.5px; color: var(--accent-blue); background: rgba(64,196,255,0.12); padding: 1px 6px; border-radius: 4px;">Vía: ${item.viaPorDefecto || "-"}</span>
                        ${item.dosisMaxima ? `<span style="margin-left: 4px; font-size: 10.5px; color: #ff9800; background: rgba(255,152,0,0.12); padding: 1px 6px; border-radius: 4px;">Máx: ${item.dosisMaxima}</span>` : ""}
                    </div>
                    <div style="font-size: 10.5px; color: var(--text-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${item.categoria || "Sin categoría"} ${item.alertaSobredosis ? `· ${item.alertaSobredosis}` : ""}
                    </div>
                </div>
                <div style="display: flex; gap: 6px; flex-shrink: 0;">
                    <button type="button" onclick="window.cargarMedicamentoParaEditar('${encNombre}')" style="background: rgba(64,196,255,0.15); color: var(--accent-blue); border: 1px solid rgba(64,196,255,0.35); border-radius: 6px; padding: 4px 9px; font-size: 10.5px; font-weight: 800; cursor: pointer;">
                        EDITAR
                    </button>
                    <button type="button" onclick="window.eliminarMedicamentoDeCatalogo('${encNombre}')" style="background: rgba(255,82,82,0.14); color: var(--accent-red); border: 1px solid rgba(255,82,82,0.35); border-radius: 6px; padding: 4px 8px; font-size: 10.5px; font-weight: 800; cursor: pointer;">
                        BORRAR
                    </button>
                </div>
            </div>
        `;
    }).join("");
};

window.guardarMedicamentoEnCatalogo = async function () {
    if (!window.tienePermisoGestionCatalogo()) return;

    const nombreLimpio = (document.getElementById("cat-med-nombre")?.value || "").replace(/\s+/g, " ").trim();
    const viaLimpia = (document.getElementById("cat-med-via")?.value || "").trim().toUpperCase();
    const dosisMaxLimpia = (document.getElementById("cat-med-max")?.value || "").replace(",", ".").trim();
    const categoriaLimpia = (document.getElementById("cat-med-categoria")?.value || "").replace(/\s+/g, " ").trim();
    const alertaLimpia = (document.getElementById("cat-med-alerta")?.value || "").replace(/\s+/g, " ").trim();

    if (!nombreLimpio || !viaLimpia) {
        alert("⚠️ Complete al menos el Nombre del Medicamento y su Vía por Defecto.");
        return;
    }

    const btn = document.getElementById("cat-btn-guardar");
    const htmlOriginal = btn ? btn.innerHTML : "";
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="material-icons-round" style="font-size: 18px; animation: spin 1.2s linear infinite;">sync</span> GUARDANDO EN FIRESTORE...`;
    }

    try {
        const refCatalogo = doc(window.db, "config_maestra", "catalogo_cdss");
        const refListas = doc(window.db, "config_maestra", "listas_desplegables");

        // Leer la versión más fresca en la nube para no pisar cambios concurrentes
        const [snapCat, snapListas] = await Promise.all([getDoc(refCatalogo), getDoc(refListas)]);
        let farmacos = snapCat.exists() && Array.isArray(snapCat.data().farmacos) ? [...snapCat.data().farmacos] : [];
        let nombres = snapListas.exists() && Array.isArray(snapListas.data().nombresMedicamentos) ? [...snapListas.data().nombresMedicamentos] : [];

        const claveNueva = window.normalizarClaveCatalogo(nombreLimpio);
        const claveEditando = window.medicamentoCatalogoEnEdicion
            ? window.normalizarClaveCatalogo(window.medicamentoCatalogoEnEdicion)
            : "";

        // Bloquear duplicados reales al crear un medicamento nuevo
        const yaExiste = farmacos.some(f => {
            const k = window.normalizarClaveCatalogo(f.medicamento);
            return k === claveNueva && k !== claveEditando;
        });

        if (yaExiste) {
            alert("⚠️ Este medicamento ya existe en el catálogo (coincidencia detectada ignorando espacios/mayúsculas). Búsquelo abajo para editarlo.");
            return;
        }

        const nuevoRegistro = {
            medicamento: nombreLimpio,
            categoria: categoriaLimpia || "Arsenal Hospitalario",
            dosisMaxima: dosisMaxLimpia,
            viaPorDefecto: viaLimpia,
            alertaSobredosis: alertaLimpia
        };

        if (window.medicamentoCatalogoEnEdicion) {
            // Reemplazar en catalogo_cdss
            const idxCat = farmacos.findIndex(f => f.medicamento === window.medicamentoCatalogoEnEdicion);
            if (idxCat >= 0) farmacos[idxCat] = nuevoRegistro;
            else farmacos.push(nuevoRegistro);

            // Reemplazar en listas_desplegables (limpiando el nombre antiguo si cambió)
            nombres = nombres.filter(n => window.normalizarClaveCatalogo(n) !== claveEditando && window.normalizarClaveCatalogo(n) !== claveNueva);
            nombres.push(nombreLimpio);
        } else {
            farmacos.push(nuevoRegistro);
            if (!nombres.some(n => window.normalizarClaveCatalogo(n) === claveNueva)) {
                nombres.push(nombreLimpio);
            }
        }

        // Ordenar ambos alfabéticamente
        farmacos.sort((a, b) => (a.medicamento || "").localeCompare(b.medicamento || "", "es"));
        nombres.sort((a, b) => a.localeCompare(b, "es"));

        // Guardar de forma sincronizada en Firestore
        await Promise.all([
            setDoc(refCatalogo, { farmacos }, { merge: true }),
            setDoc(refListas, { nombresMedicamentos: nombres }, { merge: true })
        ]);

        // Actualizar memoria local al instante (disponible de inmediato en la grilla sin recargar)
        window.datosGlobales.catalogo = farmacos;
        window.datosGlobales.nombres = nombres;

        const accionTexto = window.medicamentoCatalogoEnEdicion ? "actualizado" : "agregado";
        window.mostrarToastFarmacia(
            `<b>${nombreLimpio}</b> (Vía: ${viaLimpia}) fue ${accionTexto} y ya está disponible en la grilla.`,
            "✅ Arsenal Actualizado"
        );

        window.limpiarFormularioCatalogoMeds();
        window.renderizarListaCatalogoModal();
    } catch (err) {
        console.error("Error guardando medicamento en catálogo:", err);
        alert("❌ Error al guardar en Firestore: " + err.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = htmlOriginal || `<span class="material-icons-round" style="font-size: 18px;">cloud_upload</span> GUARDAR MEDICAMENTO EN FIREBASE`;
        }
    }
};

window.eliminarMedicamentoDeCatalogo = async function (nombreCodificado) {
    if (!window.tienePermisoGestionCatalogo()) return;
    const nombreBorrar = decodeURIComponent(nombreCodificado);
    if (!confirm(`⚠️ ¿Eliminar "${nombreBorrar}" del catálogo CDSS y de la lista desplegable de todos los usuarios?`)) return;

    try {
        const refCatalogo = doc(window.db, "config_maestra", "catalogo_cdss");
        const refListas = doc(window.db, "config_maestra", "listas_desplegables");

        const [snapCat, snapListas] = await Promise.all([getDoc(refCatalogo), getDoc(refListas)]);
        const claveBorrar = window.normalizarClaveCatalogo(nombreBorrar);

        const farmacos = (snapCat.exists() && Array.isArray(snapCat.data().farmacos) ? snapCat.data().farmacos : [])
            .filter(f => window.normalizarClaveCatalogo(f.medicamento) !== claveBorrar);

        const nombres = (snapListas.exists() && Array.isArray(snapListas.data().nombresMedicamentos) ? snapListas.data().nombresMedicamentos : [])
            .filter(n => window.normalizarClaveCatalogo(n) !== claveBorrar);

        await Promise.all([
            setDoc(refCatalogo, { farmacos }, { merge: true }),
            setDoc(refListas, { nombresMedicamentos: nombres }, { merge: true })
        ]);

        window.datosGlobales.catalogo = farmacos;
        window.datosGlobales.nombres = nombres;

        if (window.medicamentoCatalogoEnEdicion === nombreBorrar) {
            window.limpiarFormularioCatalogoMeds();
        }
        window.renderizarListaCatalogoModal();
        window.mostrarToastFarmacia(`Se eliminó <b>${nombreBorrar}</b> del arsenal.`, "🗑️ Medicamento Eliminado");
    } catch (err) {
        alert("❌ Error al eliminar medicamento: " + err.message);
    }
};

// ============================================================================
// 25. COPILOTO INTERACTIVO PASO A PASO (PERFIL, GESTIÓN, DESPACHO Y CONSOLIDADO)
// ============================================================================
window.copilotoEstado = {
    activo: false,
    pasoActualId: "paciente",
    filaActiva: 0,
    ladoDerecho: false,
    minimizado: false,
    ultimoMedDetectado: ""
};

window.analizarConsejoPotenciaCopiloto = function (nombreMedRaw) {
    const medOrig = (nombreMedRaw || "").trim();
    const medNorm = window.quitarTildes(medOrig.toLowerCase());

    if (!medOrig) {
        return `Ingresa la dosis indicada respetando siempre la unidad en la que viene expresado el medicamento (ej: si es <b>500 mg</b> y la indicación dice <b>1 g</b>, escribe <b>1000 mg</b>).`;
    }

    const esEnema = medNorm.includes("fleet") || medNorm.includes("enema");
    const esPomada = ["crema", "pomada", "unguento", "mupirocina", "clotrimazol", "mometasona 0.1", "hidrocortisona 1%", "nistatina 10"].some(k => medNorm.includes(k));
    const esInhalador = ["salbutamol", "ipratropio", "budesonida", "formoterol", "fluticasona", "brexotide", "tiotropio", "olodaterol"].some(k => medNorm.includes(k));
    const esLiquido = (typeof DB_LIQUIDOS !== "undefined" && Object.keys(DB_LIQUIDOS).some(k => medNorm.includes(window.quitarTildes(k.toLowerCase())))) ||
        medNorm.includes("jarabe") || medNorm.includes("suspension") || medNorm.includes("gotas");
    const esAlbumina = medNorm.includes("albumina");
    const esCaja30Comp = medNorm.includes("hidralazina") || medNorm.includes("bupropion");

    if (esEnema || esPomada) {
        return `Elegiste <b>${medOrig}</b>. Para esta presentación selecciona únicamente <b>Aplicar</b> en la casilla <b>Dosis</b> y luego elige la frecuencia en Posología (ej: <b>Carga</b> o <b>c/24h</b>).`;
    }

    if (esInhalador) {
        return `Elegiste <b>${medOrig}</b> (inhalador). Ingresa la dosis en <b>puff</b> (ej: <b>2 puff</b>). El panel derecho <b>MULTIDOSIS</b> descontará los puffs automáticamente y marcará <b>T</b> los días siguientes.`;
    }

    if (esLiquido) {
        return `Elegiste <b>${medOrig}</b> (líquido oral / gotas). Ingresa la dosis en <b>mL</b> o <b>gotas</b> (ej: <b>5 mL</b> o <b>10 gotas</b>). El panel derecho calculará la duración del frasco y cuándo corresponde <b>T</b>.`;
    }

    if (esAlbumina) {
        return `Elegiste <b>${medOrig}</b>. Ingresa la dosis en <b>g</b> (ej: <b>10 g</b> o <b>20 g</b>) y su posología. Como tiene protocolo institucional, se abrirá el asistente para seleccionar diagnóstico y confirmar la <b>Receta SIDRA</b>.`;
    }

    if (esCaja30Comp) {
        const ejemploMg = medNorm.includes("bupropion") ? "150 mg" : "50 mg";
        return `Elegiste <b>${medOrig}</b> (potencia en <b>mg</b>). Escribe la dosis en <b>mg</b> (ej: <b>${ejemploMg}</b>). Recuerda que Farmacia la entrega por caja de <b>30 comprimidos</b>: marcará <b>30</b> hoy y llevará el saldo en el panel derecho.`;
    }

    // Evaluar unidad principal fuera de paréntesis (ej. "Paracetamol 1 g (10 mg/100 mL)" -> "g")
    const medSinPar = medNorm.replace(/\([^)]*\)/g, "").trim();
    const matchPotencia = medSinPar.match(/(\d+(?:[.,]\d+)?)\s*(mcg|mg|g|ui|u)\b/i);

    if (matchPotencia) {
        const valorBase = parseFloat(matchPotencia[1].replace(",", "."));
        const unidad = matchPotencia[2].toLowerCase();

        if (unidad === "mg") {
            const ejemploDoble = Math.round(valorBase * 2 * 100) / 100;
            const notaGramos = valorBase === 500
                ? `Por ejemplo, si la receta indica <b>1 g</b>, debes escribir <b>1000 mg</b> usando la potencia del medicamento (2 unidades de 500 mg).`
                : `Por ejemplo, si indican el doble de la concentración, escribe <b>${ejemploDoble} mg</b> (si la receta viene en gramos, conviértela a <b>mg</b> para respetar la potencia del fármaco).`;
            return `Elegiste <b>${medOrig}</b> (expresado en <b>mg</b>). ${notaGramos}`;
        }

        if (unidad === "g") {
            return `Elegiste <b>${medOrig}</b> (concentración principal en <b>g</b>). Escribe la dosis en gramos (ej: <b>${valorBase} g</b> o <b>${valorBase * 2} g</b>); si escribes <b>500 mg</b>, el sistema también lo convertirá automáticamente.`;
        }

        if (unidad === "mcg") {
            return `Elegiste <b>${medOrig}</b> (potencia en <b>mcg</b>). Ingresa la dosis exacta en <b>mcg</b>. Si es una infusión continua por peso (ej: Dexmedetomidina), asegúrate de tener registrado el <b>Peso (kg)</b> arriba.`;
        }

        if (unidad === "ui" || unidad === "u") {
            return `Elegiste <b>${medOrig}</b> (dosificado en <b>UI</b>). Ingresa el valor en Unidades Internacionales (ej: <b>${valorBase} UI</b> o la dosis indicada en la receta).`;
        }
    }

    return `Elegiste <b>${medOrig}</b>. Selecciona o escribe la dosis respetando su unidad principal, o elige <b>BIC</b> si corresponde a bomba de infusión continua.`;
};

window.COPILOTO_PASOS = [
    {
        id: "paciente",
        bloque: "PERFIL",
        titulo: "1. Datos del Paciente",
        selector: ".patient-grid",
        descripcion: () => `Completa primero los datos clave en la ficha superior: <b>Paciente</b>, <b>Peso (kg)</b> (vital para infusiones), <b>Servicio / Cama</b>, <b>N° Ficha</b>, <b>RUT</b> y <b>Alergias</b>.<br><span style="opacity:0.85;">💡 Apenas llenes el Nombre o presiones Siguiente, pasaremos a estampar la fecha.</span>`
    },
    {
        id: "fecha",
        bloque: "PERFIL",
        titulo: "2. Estampar Fecha de Inicio (▶)",
        selector: ".med-grid thead tr:nth-child(2) th:nth-child(6) .btn-nuevo-dia",
        descripcion: () => `Presiona el botón verde <b>▶</b> en la primera columna para estampar automáticamente la fecha de hoy y activar el cálculo del Día 1.`
    },
    {
        id: "farmaco",
        bloque: "PERFIL",
        titulo: "3. Ingresar el Medicamento",
        selector: () => `#grillaFila tr[data-row="${window.copilotoEstado.filaActiva}"] input[data-lista="nombres"]`,
        descripcion: () => `Haz clic en la fila resaltada y escribe un medicamento (por ejemplo, <b>Paracetamol 500 mg</b>) eligiéndolo del menú desplegable.<br><span style="opacity:0.85;">⚡ Al elegirlo, la <b>Vía</b> se completará sola y saltaremos directo a <b>Dosis</b> con instrucciones según su potencia.</span>`
    },
    {
        id: "dosis",
        bloque: "PERFIL",
        titulo: "4. Dosis según Potencia del Fármaco",
        selector: () => `#grillaFila tr[data-row="${window.copilotoEstado.filaActiva}"] input[data-lista="dosis"]`,
        descripcion: () => {
            const inpMed = document.querySelector(`#grillaFila tr[data-row="${window.copilotoEstado.filaActiva}"] input[data-lista="nombres"]`);
            const medActual = inpMed ? inpMed.value.trim() : window.copilotoEstado.ultimoMedDetectado;
            return window.analizarConsejoPotenciaCopiloto(medActual);
        }
    },
    {
        id: "posologia",
        bloque: "PERFIL",
        titulo: "5. Posología y Cálculo Automático",
        selector: () => `#grillaFila tr[data-row="${window.copilotoEstado.filaActiva}"] input[data-lista="posologias"]`,
        descripcion: () => `Ahora elige o escribe la frecuencia (ej: <b>c/8h</b>, <b>c/12h</b>, <b>c/24h</b> o <b>Carga</b>).<br><span style="opacity:0.85;">🔢 El sistema calculará las unidades exactas en la columna de hoy, revisará alertas <b>CDSS</b> (sobredosis/interacciones) y guardará en la nube.</span>`
    },
    {
        id: "despacho_dia",
        bloque: "PERFIL",
        titulo: "6. Confirmar Entrega (✓) y Día Siguiente",
        selector: () => `#grillaFila tr[data-row="${window.copilotoEstado.filaActiva}"] td.cell-day`,
        descripcion: () => `¡Listo el cálculo! Aquí tienes 3 herramientas clave:<br>• <b>Check (✓):</b> marca el recuadro junto al número cuando ya entregaste el medicamento.<br>• <b>Días / Horas:</b> arriba puedes ajustar despacho por fin de semana o fracciones (6h, 8h, 12h) en turno noche.<br>• <b>Botón ▶ del Día 2+:</b> abre la <b>Conciliación Activa</b> para arrastrar el tratamiento o marcar <b>S/I</b>.`
    },
    {
        id: "gestion_btn",
        bloque: "GESTIÓN",
        titulo: "7. Menú Gestión de Cama / Egreso",
        selector: 'button[onclick="abrirModalGestion()"]',
        descripcion: () => `¿Necesitas <b>dar de alta</b>, <b>trasladar de servicio/cama</b>, enviar a <b>tránsito</b> o <b>limpiar</b> el perfil? Haz clic en el botón azul <b>GESTIÓN DE CAMA / EGRESO</b>.<br><span style="opacity:0.85;">⚠️ Requisito: la cama debe tener un nombre de paciente escrito para abrir este menú.</span>`
    },
    {
        id: "gestion_modal",
        bloque: "GESTIÓN",
        titulo: "8. Acciones de Gestión del Paciente",
        selector: "#modal-gestion .gestion-opciones",
        descripcion: () => `Haz clic en cualquiera de las 4 tarjetas y te explicaré paso a paso qué hacer:<br>• <b>Traslado de Cama:</b> mueve o intercambia pacientes entre camas/servicios.<br>• <b>Enviar a Tránsito:</b> libera la cama sin destino fijo (queda en el panel derecho).<br>• <b>Egreso Clínico:</b> registra Alta/Traslado/Fallecimiento y genera comprobante.<br>• <b>Limpiar Perfil:</b> vacía todo o borra solo medicamentos para practicar.`
    },
    {
        id: "gestion_traslado",
        bloque: "GESTIÓN",
        titulo: "↳ Guía: Trasladar de Servicio o Cama",
        selector: "#form-traslado",
        descripcion: () => `<b>Cómo trasladar:</b><br>1. Selecciona el <b>Servicio Destino</b> y luego la <b>Nueva Cama</b>.<br>2. Si la cama destino está ocupada, el sistema te avisará y te permitirá <b>INTERCAMBIAR</b> ambos pacientes automáticamente.<br>3. Presiona <b>TRASLADAR PACIENTE</b> para mover el historial completo.`
    },
    {
        id: "gestion_transito",
        bloque: "GESTIÓN",
        titulo: "↳ Guía: Enviar a Tránsito y Rescatar",
        selector: "#btn-ejecutar-gestion",
        descripcion: () => `<b>Cómo usar Tránsito:</b><br>1. Presiona <b>ENVIAR A TRÁNSITO</b> para liberar esta cama sin perder el perfil.<br>2. El paciente aparecerá en la pestaña <b>PACIENTE EN TRÁNSITO</b> del panel derecho.<br>3. Cuando tenga cama asignada, sitúate en esa cama vacía y presiona <b>RESCATAR</b> (o <b>ALTA</b> si finalmente egresó).`
    },
    {
        id: "gestion_egreso",
        bloque: "GESTIÓN",
        titulo: "↳ Guía: Dar de Alta / Egreso Clínico",
        selector: "#form-egreso",
        descripcion: () => `<b>Cómo dar de alta:</b><br>1. Selecciona el motivo (<b>Alta Médica</b>, Traslado externo, Fallecimiento o Error).<br>2. Presiona <b>ARCHIVAR EGRESO</b>: el perfil se guardará en el <b>Archivo Histórico</b> (solo lectura) y liberará la cama.<br>3. Al finalizar, puedes aceptar imprimir el <b>Comprobante de Alta</b> con firmas de retiro.`
    },
    {
        id: "gestion_limpiar",
        bloque: "GESTIÓN",
        titulo: "↳ Guía: Limpiar Perfil",
        selector: "#form-limpiar",
        descripcion: () => `<b>Opciones de limpieza:</b><br>• <b>Vaciar Todo el Perfil:</b> elimina paciente y medicamentos de esta cama en la nube.<br>• <b>SÓLO borrar Medicamentos:</b> mantiene los datos del paciente y deja limpia la grilla y fechas (ideal para practicar o reiniciar esquema).`
    },
    {
        id: "despacho_btn",
        bloque: "DESPACHO",
        titulo: "9. Módulo de Despacho (Bodega)",
        selector: 'button[onclick="abrirDespachoModal()"]',
        descripcion: () => `Para registrar entregas masivas de <b>Nutriciones</b>, <b>Soluciones/Sueros</b> y <b>Stock Clínico</b> por servicio, haz clic en el botón verde <b>MÓDULO DE DESPACHO</b>.`
    },
    {
        id: "despacho_modal",
        bloque: "DESPACHO",
        titulo: "10. Uso del Módulo de Despacho",
        selector: "#modalDespachoBox .desp-top-bar",
        descripcion: () => `<b>Flujo dentro del Módulo de Despacho:</b><br>1. Elige el <b>Servicio</b> arriba a la derecha (ej: UCI Norte, Medicina).<br>2. Cambia entre <b>Nutriciones</b>, <b>Soluciones</b> y <b>Stock Clínico</b>; usa <b>− / +</b> o haz clic en el número para abrir el teclado táctil.<br>3. Entra a <b>HOJA DE RUTA</b> para ver el total consolidado e <b>Imprimir Ruta</b>. Al terminar el día puedes limpiar con <b>Borrar Día</b>.`
    },
    {
        id: "consolidado_btn",
        bloque: "CONSOLIDADO",
        titulo: "11. Consolidado de Servicio (Rebaja Stock)",
        selector: 'button[onclick="window.abrirModalConsolidadoServicio()"]',
        descripcion: () => `Al final del turno, haz clic en el botón morado <b>CONSOLIDADO SERVICIO</b> para sumar automáticamente todo lo despachado en todas las camas de un servicio.`
    },
    {
        id: "consolidado_modal",
        bloque: "CONSOLIDADO",
        titulo: "12. Planilla de Cargo y Rebaja de Stock",
        selector: "#modal-consolidado-servicio .modal-container",
        descripcion: () => `<b>Cómo obtener la rebaja de stock:</b><br>1. Verifica el <b>Servicio</b> y la <b>Fecha a Rebajar</b> arriba (por defecto toma hoy).<br>2. El sistema suma solo entregas reales e ignora automáticamente <b>T</b>, <b>S/I</b> y guiones.<br>3. Presiona <b>IMPRIMIR HOJA DE CARGO / REBAJA DE STOCK</b> para generar la planilla con desglose por cama y casilla de digitación.`
    }
];

window.limpiarFocoCopiloto = function () {
    document.querySelectorAll(".copiloto-foco").forEach(el => el.classList.remove("copiloto-foco"));
};

window.obtenerIndicePasoCopiloto = function (idPaso) {
    return window.COPILOTO_PASOS.findIndex(p => p.id === idPaso);
};

window.irAPasoCopiloto = function (idPaso) {
    const paso = window.COPILOTO_PASOS.find(p => p.id === idPaso);
    if (!paso) return;

    window.copilotoEstado.activo = true;
    window.copilotoEstado.pasoActualId = paso.id;
    window.copilotoEstado.minimizado = false;

    window.asegurarWidgetCopiloto();
    window.renderizarWidgetCopiloto();
    window.aplicarFocoElementoCopiloto(paso);
};

window.aplicarFocoElementoCopiloto = function (paso) {
    window.limpiarFocoCopiloto();
    if (!paso || !paso.selector) return;

    const sel = typeof paso.selector === "function" ? paso.selector() : paso.selector;
    const target = document.querySelector(sel);
    if (!target) return;

    target.classList.add("copiloto-foco");

    // Evitar desplazar la pantalla si estamos dentro de un modal ya visible
    const enModal = target.closest(".modal-overlay");
    if (!enModal) {
        try {
            target.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
        } catch (e) { }
    }
};

window.navegarPasoCopiloto = function (delta) {
    // Saltar los sub-pasos internos de Gestión (gestion_traslado, etc.) al usar Atrás / Siguiente manual
    const secuenciaPrincipal = [
        "paciente", "fecha", "farmaco", "dosis", "posologia", "despacho_dia",
        "gestion_btn", "despacho_btn", "consolidado_btn"
    ];

    let actual = window.copilotoEstado.pasoActualId;
    if (actual.startsWith("gestion_")) actual = "gestion_btn";
    else if (actual === "despacho_modal") actual = "despacho_btn";
    else if (actual === "consolidado_modal") actual = "consolidado_btn";

    const idx = secuenciaPrincipal.indexOf(actual);
    const nuevoIdx = Math.max(0, Math.min(secuenciaPrincipal.length - 1, (idx === -1 ? 0 : idx) + delta));
    window.irAPasoCopiloto(secuenciaPrincipal[nuevoIdx]);
};

window.asegurarWidgetCopiloto = function () {
    let widget = document.getElementById("copiloto-farmaperfil");
    if (widget) return widget;

    widget = document.createElement("div");
    widget.id = "copiloto-farmaperfil";
    widget.innerHTML = `
        <div class="copiloto-header">
            <div style="display:flex; align-items:center; gap:8px;">
                <span class="material-icons-round" style="color: var(--accent-green); font-size: 20px;">assistant</span>
                <span id="copiloto-badge-bloque" class="copiloto-badge">GUÍA ACTIVA</span>
            </div>
            <div style="display:flex; align-items:center; gap:4px;">
                <button type="button" class="copiloto-icon-btn" onclick="window.alternarLadoCopiloto()" title="Mover a la izquierda / derecha">
                    <span class="material-icons-round" style="font-size:16px;">swap_horiz</span>
                </button>
                <button type="button" class="copiloto-icon-btn" onclick="window.alternarMinimizarCopiloto()" title="Minimizar / Expandir">
                    <span class="material-icons-round" id="copiloto-icono-min" style="font-size:16px;">remove</span>
                </button>
                <button type="button" class="copiloto-icon-btn copiloto-btn-close" onclick="window.detenerCopilotoInteractivo()" title="Cerrar guía interactiva">
                    <span class="material-icons-round" style="font-size:16px;">close</span>
                </button>
            </div>
        </div>
        <div id="copiloto-cuerpo" class="copiloto-cuerpo">
            <div id="copiloto-titulo" class="copiloto-titulo"></div>
            <div id="copiloto-texto" class="copiloto-texto"></div>
            <div class="copiloto-atajos">
                <button type="button" onclick="window.irAPasoCopiloto('paciente')" data-bloque="PERFIL">Perfil</button>
                <button type="button" onclick="window.irAPasoCopiloto('gestion_btn')" data-bloque="GESTIÓN">Alta/Traslado</button>
                <button type="button" onclick="window.irAPasoCopiloto('despacho_btn')" data-bloque="DESPACHO">Despacho</button>
                <button type="button" onclick="window.irAPasoCopiloto('consolidado_btn')" data-bloque="CONSOLIDADO">Consolidado</button>
            </div>
            <div class="copiloto-footer">
                <button type="button" class="copiloto-nav-btn" onclick="window.navegarPasoCopiloto(-1)">◀ Atrás</button>
                <button type="button" class="copiloto-nav-btn primary" onclick="window.navegarPasoCopiloto(1)">Siguiente ▶</button>
            </div>
        </div>
    `;
    document.body.appendChild(widget);
    return widget;
};

window.renderizarWidgetCopiloto = function () {
    const widget = document.getElementById("copiloto-farmaperfil");
    if (!widget) return;

    const paso = window.COPILOTO_PASOS.find(p => p.id === window.copilotoEstado.pasoActualId);
    if (!paso) return;

    widget.style.display = "flex";
    widget.classList.toggle("lado-derecho", window.copilotoEstado.ladoDerecho);
    widget.classList.toggle("minimizado", window.copilotoEstado.minimizado);

    const badge = document.getElementById("copiloto-badge-bloque");
    const titulo = document.getElementById("copiloto-titulo");
    const texto = document.getElementById("copiloto-texto");
    const iconoMin = document.getElementById("copiloto-icono-min");

    if (badge) badge.textContent = `GUÍA · ${paso.bloque}`;
    if (titulo) titulo.textContent = paso.titulo;
    if (texto) texto.innerHTML = paso.descripcion();
    if (iconoMin) iconoMin.textContent = window.copilotoEstado.minimizado ? "open_in_full" : "remove";

    widget.querySelectorAll(".copiloto-atajos button").forEach(btn => {
        btn.classList.toggle("activo", btn.dataset.bloque === paso.bloque);
    });
};

window.alternarLadoCopiloto = function () {
    window.copilotoEstado.ladoDerecho = !window.copilotoEstado.ladoDerecho;
    window.renderizarWidgetCopiloto();
};

window.alternarMinimizarCopiloto = function () {
    window.copilotoEstado.minimizado = !window.copilotoEstado.minimizado;
    window.renderizarWidgetCopiloto();
};

window.detenerCopilotoInteractivo = function () {
    window.copilotoEstado.activo = false;
    window.limpiarFocoCopiloto();
    const widget = document.getElementById("copiloto-farmaperfil");
    if (widget) widget.style.display = "none";
};

// ============================================================================
// SENSORES EN TIEMPO REAL DEL COPILOTO (REACCIONAN A CADA ACCIÓN DEL USUARIO)
// ============================================================================
window.registrarSensoresCopiloto = function () {
    if (window._copilotoListenersRegistrados) return;
    window._copilotoListenersRegistrados = true;

    // 1. Detectar clics en botones de Fecha, Gestión de Cama, Despacho y Consolidado
    document.addEventListener("click", function (e) {
        if (!window.copilotoEstado.activo) return;
        const target = e.target;

        // Botón ▶ de fecha Día 1
        if (target.closest(".med-grid thead tr:nth-child(2) th:nth-child(6) .btn-nuevo-dia")) {
            setTimeout(() => {
                if (window.copilotoEstado.activo && window.copilotoEstado.pasoActualId === "fecha") {
                    window.irAPasoCopiloto("farmaco");
                    const inpMed = document.querySelector(`#grillaFila tr[data-row="${window.copilotoEstado.filaActiva}"] input[data-lista="nombres"]`);
                    if (inpMed) inpMed.focus();
                }
            }, 150);
            return;
        }

        // Botón GESTIÓN DE CAMA / EGRESO -> detectar si se abrió #modal-gestion
        if (target.closest('button[onclick="abrirModalGestion()"]')) {
            setTimeout(() => {
                const modalGest = document.getElementById("modal-gestion");
                if (window.copilotoEstado.activo && modalGest && modalGest.style.display === "flex") {
                    window.irAPasoCopiloto("gestion_modal");
                }
            }, 120);
            return;
        }

        // Tarjetas internas de Gestión de Paciente (Traslado / Tránsito / Egreso / Limpiar)
        const cardGestion = target.closest("#card-traslado, #card-transito, #card-egreso, #card-limpiar");
        if (cardGestion) {
            const mapaCards = {
                "card-traslado": "gestion_traslado",
                "card-transito": "gestion_transito",
                "card-egreso": "gestion_egreso",
                "card-limpiar": "gestion_limpiar"
            };
            const destino = mapaCards[cardGestion.id];
            if (destino) setTimeout(() => window.irAPasoCopiloto(destino), 80);
            return;
        }

        // Botón MÓDULO DE DESPACHO -> detectar apertura de #modalDespachoOverlay
        if (target.closest('button[onclick="abrirDespachoModal()"]')) {
            setTimeout(() => {
                const modalDesp = document.getElementById("modalDespachoOverlay");
                if (window.copilotoEstado.activo && modalDesp && modalDesp.style.display === "flex") {
                    window.irAPasoCopiloto("despacho_modal");
                }
            }, 150);
            return;
        }

        // Botón CONSOLIDADO SERVICIO -> detectar apertura de #modal-consolidado-servicio
        if (target.closest('button[onclick="window.abrirModalConsolidadoServicio()"]')) {
            setTimeout(() => {
                const modalCons = document.getElementById("modal-consolidado-servicio");
                if (window.copilotoEstado.activo && modalCons && modalCons.style.display === "flex") {
                    window.irAPasoCopiloto("consolidado_modal");
                }
            }, 180);
            return;
        }
    }, true);

    // 2. Detectar selección de medicamento, dosis y posología en cualquier fila de la grilla
    document.getElementById("grillaFila")?.addEventListener("change", function (e) {
        if (!window.copilotoEstado.activo) return;
        const inp = e.target;
        if (!inp || inp.tagName !== "INPUT") return;

        const fila = inp.closest("tr");
        if (!fila) return;
        const rowId = parseInt(fila.dataset.row, 10);
        if (!isNaN(rowId)) window.copilotoEstado.filaActiva = rowId;

        const listId = inp.getAttribute("data-lista");

        if (listId === "nombres" && inp.value.trim() !== "") {
            window.copilotoEstado.ultimoMedDetectado = inp.value.trim();
            setTimeout(() => window.irAPasoCopiloto("dosis"), 80);
        } else if (listId === "dosis" && inp.value.trim() !== "") {
            setTimeout(() => window.irAPasoCopiloto("posologia"), 80);
        } else if (listId === "posologias" && inp.value.trim() !== "") {
            setTimeout(() => window.irAPasoCopiloto("despacho_dia"), 120);
        }
    });

    // 3. Si el usuario hace clic directamente en Dosis de una fila que ya tiene fármaco, actualizar el consejo de potencia al instante
    document.getElementById("grillaFila")?.addEventListener("focusin", function (e) {
        if (!window.copilotoEstado.activo) return;
        const inp = e.target;
        if (!inp || inp.tagName !== "INPUT") return;

        const fila = inp.closest("tr");
        if (!fila) return;
        const rowId = parseInt(fila.dataset.row, 10);
        if (!isNaN(rowId)) window.copilotoEstado.filaActiva = rowId;

        const listId = inp.getAttribute("data-lista");
        const medNombre = fila.querySelector('input[data-lista="nombres"]')?.value.trim() || "";

        if (listId === "dosis" && medNombre) {
            window.copilotoEstado.ultimoMedDetectado = medNombre;
            window.irAPasoCopiloto("dosis");
        } else if (listId === "posologias" && medNombre && fila.querySelector('input[data-lista="dosis"]')?.value.trim()) {
            window.irAPasoCopiloto("posologia");
        }
    });

    // 4. Cuando termine de ingresar los datos del paciente (ej. RUT o Diagnóstico), invitar a estampar la fecha si está en el Paso 1
    document.querySelector(".patient-grid")?.addEventListener("change", function (e) {
        if (!window.copilotoEstado.activo || window.copilotoEstado.pasoActualId !== "paciente") return;
        const tieneNombre = (document.getElementById("paciente")?.value || "").trim().length >= 3;
        const tieneFecha = (document.querySelector(".header-fecha")?.value || "").trim() !== "";
        if (tieneNombre && !tieneFecha && (e.target.id === "rut" || e.target.id === "diagnostico" || e.target.id === "ficha")) {
            window.irAPasoCopiloto("fecha");
        }
    });
};

// ============================================================================
// SELECTOR DEL BOTÓN DE AYUDA (?) — INTEGRA COPILOTO + RECORRIDO RÁPIDO
// ============================================================================
const _iniciarTourDriverBase = window.iniciarTutorialFarmaPerfil;

window.abrirSelectorGuiaInteractiva = function () {
    let modal = document.getElementById("modal-selector-guia");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-selector-guia";
        modal.className = "modal-overlay";
        modal.style.cssText = "z-index: 999999999; display: none;";
        modal.innerHTML = `
            <div class="modal-container" style="width: 640px; max-width: 95vw;">
                <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 12px;">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <span class="material-icons-round icon" style="color: var(--accent-green); font-size: 38px; background: rgba(0,230,118,0.12); padding: 10px; border-radius: 50%;">school</span>
                        <div>
                            <div style="font-size: 18px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">CENTRO DE AYUDA INTERACTIVA</div>
                            <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">Elige el copiloto paso a paso en vivo o salta directo a la acción que necesitas realizar.</div>
                        </div>
                    </div>
                    <button type="button" onclick="window.cerrarSelectorGuiaInteractiva()" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 34px; height: 34px; cursor: pointer; display:flex; align-items:center; justify-content:center;">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>

                <button type="button" class="guia-opcion-principal" onclick="window.iniciarCopilotoDesde('paciente')">
                    <span class="material-icons-round" style="font-size: 28px;">assistant</span>
                    <div style="text-align:left; flex:1;">
                        <div style="font-size: 14px; font-weight: 900;">COPILOTO INTERACTIVO PASO A PASO (RECOMENDADO)</div>
                        <div style="font-size: 11.5px; opacity: 0.9; font-weight: 600; margin-top: 2px;">Te acompaña en vivo mientras llenas un perfil, adapta las indicaciones según la potencia del fármaco (mg/g/mL) y explica todos los módulos.</div>
                    </div>
                    <span class="material-icons-round">arrow_forward</span>
                </button>

                <div style="font-size: 11px; font-weight: 900; color: var(--accent-blue); text-transform: uppercase; letter-spacing: 0.5px;">
                    O ir directo a una tarea específica:
                </div>

                <div class="guia-grid-accesos">
                    <div class="guia-card-acceso" onclick="window.iniciarCopilotoDesde('farmaco')">
                        <span class="material-icons-round" style="color: var(--accent-green);">vaccines</span>
                        <b>Ingresar Fármacos y Potencia</b>
                        <span>Cómo escribir dosis en mg/g/mL, posología y conciliar días.</span>
                    </div>
                    <div class="guia-card-acceso" onclick="window.iniciarCopilotoDesde('gestion_btn')">
                        <span class="material-icons-round" style="color: var(--accent-blue);">manage_accounts</span>
                        <b>Alta, Traslado, Tránsito o Limpiar</b>
                        <span>Guía en vivo dentro del menú Gestión de Cama / Egreso.</span>
                    </div>
                    <div class="guia-card-acceso" onclick="window.iniciarCopilotoDesde('despacho_btn')">
                        <span class="material-icons-round" style="color: #34c759;">local_shipping</span>
                        <b>Módulo de Despacho</b>
                        <span>Nutriciones, soluciones, stock clínico y Hoja de Ruta.</span>
                    </div>
                    <div class="guia-card-acceso" onclick="window.iniciarCopilotoDesde('consolidado_btn')">
                        <span class="material-icons-round" style="color: #b388ff;">fact_check</span>
                        <b>Consolidado de Servicio</b>
                        <span>Sumatoria por servicio e impresión de Rebaja de Stock.</span>
                    </div>
                </div>

                <div class="modal-actions" style="margin-top: 6px; justify-content: space-between;">
                    <button type="button" class="btn-entendido" onclick="window.ejecutarTourRapidoClasico()">
                        VER RECORRIDO VISUAL RÁPIDO
                    </button>
                    <button type="button" class="btn-entendido" onclick="window.cerrarSelectorGuiaInteractiva()">
                        CERRAR
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    modal.style.display = "flex";
    setTimeout(() => modal.classList.add("show"), 15);
};

window.cerrarSelectorGuiaInteractiva = function () {
    const modal = document.getElementById("modal-selector-guia");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 220);
};

window.iniciarCopilotoDesde = function (pasoInicial = "paciente") {
    window.cerrarSelectorGuiaInteractiva();
    window.registrarSensoresCopiloto();
    window.copilotoEstado.filaActiva = 0;

    // Si elige iniciar en "farmaco", buscar la primera fila vacía para practicar sin pisar una fila llena
    if (pasoInicial === "farmaco") {
        const filas = Array.from(document.querySelectorAll("#grillaFila tr"));
        const filaLibre = filas.find(f => !f.querySelector('input[data-lista="nombres"]')?.value.trim());
        if (filaLibre) window.copilotoEstado.filaActiva = parseInt(filaLibre.dataset.row, 10) || 0;
    }

    window.irAPasoCopiloto(pasoInicial);
};

window.ejecutarTourRapidoClasico = function () {
    window.cerrarSelectorGuiaInteractiva();
    window.detenerCopilotoInteractivo();
    if (typeof _iniciarTourDriverBase === "function") {
        _iniciarTourDriverBase();
    }
};

// Reemplaza la acción del botón "?" para abrir el Centro de Ayuda Interactiva
window.iniciarTutorialFarmaPerfil = function () {
    window.abrirSelectorGuiaInteractiva();
};

// ============================================================================
// 26. RADAR DE PACIENTES DUPLICADOS Y TRASLADO AUTOMÁTICO (CAMAS + TRÁNSITO)
// ============================================================================
window._cacheRadarDuplicados = { timestamp: 0, camas: [], transito: [] };
window._duplicadosIgnoradosSesion = new Set();
window._verificacionDuplicadoEnCurso = false;

window.obtenerIndiceHospitalRadar = async function (forzarRecarga = false) {
    const ahora = Date.now();
    // Caché breve de 30s para no saturar lecturas de Firestore al pasar de un campo a otro
    if (!forzarRecarga && (ahora - window._cacheRadarDuplicados.timestamp) < 30000 && window._cacheRadarDuplicados.timestamp > 0) {
        return window._cacheRadarDuplicados;
    }

    const [snapCamas, snapTransito] = await Promise.all([
        getDocs(collection(window.db, "camas_activas")),
        getDocs(collection(window.db, "pacientes_transito"))
    ]);

    const camas = [];
    snapCamas.forEach(docSnap => {
        const d = docSnap.data();
        if (d && (d.nombre || d.ficha || d.rut_Vault || d.rut)) {
            camas.push({
                origenTipo: "CAMA",
                docId: docSnap.id,
                datos: d,
                rutPlano: d.rut_Vault ? window.descifrarDatoSensible(d.rut_Vault) : (d.rut || "")
            });
        }
    });

    const transito = [];
    snapTransito.forEach(docSnap => {
        const d = docSnap.data();
        if (d && (d.nombre || d.ficha || d.rut_Vault || d.rut)) {
            transito.push({
                origenTipo: "TRANSITO",
                docId: docSnap.id,
                datos: d,
                rutPlano: d.rut_Vault ? window.descifrarDatoSensible(d.rut_Vault) : (d.rut || "")
            });
        }
    });

    window._cacheRadarDuplicados = { timestamp: ahora, camas, transito };
    return window._cacheRadarDuplicados;
};

window.buscarCoincidenciaPacienteHospital = async function (campoDisparador) {
    if (window.isCargandoPerfil || window.isModoHistorico || window._verificacionDuplicadoEnCurso) return;

    const servicioActual = (document.getElementById("servicio")?.value || "").trim();
    const camaActual = (document.getElementById("cama")?.value || "").trim();
    if (!servicioActual || !camaActual) return;

    const idCamaActual = `${servicioActual.toLowerCase()}_${camaActual.toLowerCase()}`.replace(/\s+/g, "_");

    const rutIngresado = (document.getElementById("rut")?.value || "").trim();
    const fichaIngresada = (document.getElementById("ficha")?.value || "").trim();
    const nombreIngresado = (document.getElementById("paciente")?.value || "").trim();

    const rutLimpio = rutIngresado.replace(/[^0-9kK]/g, "").toUpperCase();
    const hashRutBuscado = rutLimpio.length >= 7 ? window.generarHashClinico(rutIngresado) : "";
    const fichaLimpia = fichaIngresada.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const nombreNorm = window.quitarTildes(nombreIngresado.toLowerCase()).replace(/\s+/g, " ").trim();
    const tokensNombre = nombreNorm.split(" ").filter(t => t.length >= 2);

    // Exigir datos mínimos suficientes para evitar falsas búsquedas
    const tieneRutValido = rutLimpio.length >= 7;
    const tieneFichaValida = fichaLimpia.length >= 4;
    const tieneNombreValido = tokensNombre.length >= 2 && nombreNorm.length >= 6;

    if (campoDisparador === "rut" && !tieneRutValido) return;
    if (campoDisparador === "ficha" && !tieneFichaValida) return;
    if (campoDisparador === "paciente" && !tieneNombreValido) return;
    if (!tieneRutValido && !tieneFichaValida && !tieneNombreValido) return;

    window._verificacionDuplicadoEnCurso = true;

    try {
        const indice = await window.obtenerIndiceHospitalRadar(false);
        const todosRegistros = [...indice.camas, ...indice.transito];

        let coincidencia = null;
        let motivoCoincidencia = "";

        for (const reg of todosRegistros) {
            // Nunca comparar contra la propia cama donde estamos escribiendo
            if (reg.origenTipo === "CAMA" && reg.docId === idCamaActual) continue;

            const d = reg.datos;
            const rutRegLimpio = (reg.rutPlano || "").replace(/[^0-9kK]/g, "").toUpperCase();
            const fichaRegLimpia = String(d.ficha || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
            const nombreRegNorm = window.quitarTildes((d.nombre || "").toLowerCase()).replace(/\s+/g, " ").trim();
            const tokensReg = nombreRegNorm.split(" ").filter(t => t.length >= 2);

            // 1. Coincidencia exacta por RUT (Prioridad máxima)
            if (tieneRutValido && ((d.rut_Hash && d.rut_Hash === hashRutBuscado) || (rutRegLimpio && rutRegLimpio === rutLimpio))) {
                coincidencia = reg;
                motivoCoincidencia = "RUT";
                break;
            }

            // 2. Coincidencia exacta por N° de Ficha
            if (tieneFichaValida && fichaRegLimpia && fichaRegLimpia === fichaLimpia) {
                coincidencia = reg;
                motivoCoincidencia = "N° de Ficha";
                break;
            }

            // 3. Coincidencia por Nombre y Apellido (bloqueada si ambos tienen RUT distintos)
            if (tieneNombreValido && tokensReg.length >= 2) {
                const rutsDistintos = tieneRutValido && rutRegLimpio.length >= 7 && rutRegLimpio !== rutLimpio;
                if (!rutsDistintos) {
                    const coincideNombreExacto = nombreRegNorm === nombreNorm;
                    const todosTokensEnDestino = tokensNombre.every(tok => tokensReg.includes(tok));
                    const todosTokensEnOrigen = tokensReg.every(tok => tokensNombre.includes(tok));

                    if (coincideNombreExacto || todosTokensEnDestino || todosTokensEnOrigen) {
                        coincidencia = reg;
                        motivoCoincidencia = "Nombre y Apellido";
                        break;
                    }
                }
            }
        }

        if (!coincidencia) return;

        // Evitar repetir la alerta si el usuario ya la descartó en esta cama
        const firmaIgnorar = `${idCamaActual}|${coincidencia.origenTipo}|${coincidencia.docId}`;
        if (window._duplicadosIgnoradosSesion.has(firmaIgnorar)) return;

        // Pausar el autoguardado mientras el operador decide
        clearTimeout(window.temporizadorGuardado);
        const estadoCargaPrevio = window.isCargandoPerfil;
        window.isCargandoPerfil = true;

        const d = coincidencia.datos;
        const esTransito = coincidencia.origenTipo === "TRANSITO";
        const ubicacionTexto = esTransito
            ? `TRÁNSITO (Proviene de: ${d.origen || "Sin origen"})`
            : `${(d.servicio || "").toUpperCase()} — ${d.cama || ""}`;
        const cantMeds = Array.isArray(d.medicamentos) ? d.medicamentos.filter(m => m.farmaco).length : 0;

        // Verificar si la cama destino ya tenía fármacos digitados para advertirlo
        const medsEnCamaActual = Array.from(document.querySelectorAll('#grillaFila input[data-lista="nombres"]'))
            .filter(i => i.value.trim() !== "").length;

        const confirmado = await window.mostrarModalPacienteDuplicado({
            esTransito,
            motivoCoincidencia,
            nombre: (d.nombre || "PACIENTE SIN NOMBRE").toUpperCase(),
            ubicacionTexto,
            rutPlano: coincidencia.rutPlano || "S/R",
            ficha: d.ficha || "S/F",
            diagnostico: d.diagnostico || "No registrado",
            cantMeds,
            servicioActual: servicioActual.toUpperCase(),
            camaActual,
            medsEnCamaActual
        });

        if (confirmado) {
            await window.ejecutarTrasladoDesdeDetector(coincidencia, servicioActual, camaActual, idCamaActual);
        } else {
            window._duplicadosIgnoradosSesion.add(firmaIgnorar);
            window.isCargandoPerfil = estadoCargaPrevio;
            window.programarAutoguardado();
        }
    } catch (err) {
        console.error("Error en radar de pacientes duplicados:", err);
        window.isCargandoPerfil = false;
    } finally {
        window._verificacionDuplicadoEnCurso = false;
    }
};

window.ejecutarTrasladoDesdeDetector = async function (coincidencia, servicioDestino, camaDestino, idCamaDestino) {
    try {
        clearTimeout(window.temporizadorGuardado);
        window.isCargandoPerfil = true;

        const coleccionOrigen = coincidencia.origenTipo === "TRANSITO" ? "pacientes_transito" : "camas_activas";
        const refOrigen = doc(window.db, coleccionOrigen, coincidencia.docId);
        const refDestino = doc(window.db, "camas_activas", idCamaDestino);

        // Descargar copia fresca para no perder ningún cambio reciente en la cama de origen
        const snapOrigen = await getDoc(refOrigen);
        if (!snapOrigen.exists()) {
            window.isCargandoPerfil = false;
            alert("⚠️ El paciente ya fue movido por otro usuario. Recargando estado...");
            window._cacheRadarDuplicados.timestamp = 0;
            return;
        }

        const datosTraslado = { ...snapOrigen.data() };

        // Conservar RUT o Ficha si el usuario los acaba de digitar y faltaban en el origen
        const rutEscrito = (document.getElementById("rut")?.value || "").trim();
        const fichaEscrita = (document.getElementById("ficha")?.value || "").trim();
        if (!datosTraslado.rut_Vault && !datosTraslado.rut && rutEscrito) {
            datosTraslado.rut_Vault = window.cifrarDatoSensible(rutEscrito);
            datosTraslado.rut_Hash = window.generarHashClinico(rutEscrito);
        }
        if (!datosTraslado.ficha && fichaEscrita) {
            datosTraslado.ficha = fichaEscrita;
        }

        // Actualizar destino y limpiar campos exclusivos de tránsito
        datosTraslado.servicio = servicioDestino;
        datosTraslado.cama = camaDestino;
        datosTraslado.ultimaModificacion = new Date().toISOString();
        delete datosTraslado.origen;
        delete datosTraslado.timestamp;
        delete datosTraslado.idDocTransito;
        delete datosTraslado.rut; // Mantener cifrado rut_Vault

        // 1. Escribir en la nueva cama y eliminar el registro antiguo
        await setDoc(refDestino, JSON.parse(JSON.stringify(datosTraslado)));
        await deleteDoc(refOrigen);

        // 2. Migrar posibles solicitudes QF pendientes que apuntaban a la cama antigua
        if (coincidencia.origenTipo === "CAMA" && Array.isArray(window.solicitudesVisacionCache)) {
            const pendientesCamaAntigua = window.solicitudesVisacionCache.filter(s => s.idCamaDoc === coincidencia.docId);
            for (const sol of pendientesCamaAntigua) {
                await updateDoc(doc(window.db, "solicitudes_qf", sol.idSolicitud), {
                    idCamaDoc: idCamaDestino,
                    servicio: servicioDestino.toUpperCase(),
                    cama: camaDestino
                }).catch(() => { });
            }
        }

        // 3. Invalidar caché y refrescar pantalla sin disparar aviso de salida
        window._cacheRadarDuplicados.timestamp = 0;
        window.datosSincronizados = true;
        window.hayCambiosSinGuardar = false;
        window.isCargandoPerfil = false;

        await window.cargarTratamientoPacienteCama();

        if (coincidencia.origenTipo === "TRANSITO" && typeof window.cargarSidebarTransito === "function") {
            window.cargarSidebarTransito();
        }

        const textoOrigen = coincidencia.origenTipo === "TRANSITO"
            ? "Tránsito"
            : `${coincidencia.datos.servicio} - ${coincidencia.datos.cama}`;

        window.mostrarToastFarmacia(
            `<b>${(datosTraslado.nombre || "Paciente").toUpperCase()}</b> trasladado desde <b>${textoOrigen}</b> hacia <b>${servicioDestino} - ${camaDestino}</b> con todo su historial.`,
            "✅ Traslado Automático Completado"
        );
    } catch (error) {
        console.error("Error ejecutando traslado automático:", error);
        window.isCargandoPerfil = false;
        alert("❌ No se pudo completar el traslado automático: " + error.message);
    }
};

// Conectar los 3 sensores de identificación del paciente al perder foco (blur)
window.iniciarSensoresRadarDuplicados = function () {
    if (window._radarDuplicadosActivo) return;
    window._radarDuplicadosActivo = true;

    const inpRut = document.getElementById("rut");
    const inpFicha = document.getElementById("ficha");
    const inpPaciente = document.getElementById("paciente");

    if (inpRut) {
        inpRut.addEventListener("blur", () => {
            setTimeout(() => window.buscarCoincidenciaPacienteHospital("rut"), 120);
        });
    }
    if (inpFicha) {
        inpFicha.addEventListener("blur", () => {
            setTimeout(() => window.buscarCoincidenciaPacienteHospital("ficha"), 120);
        });
    }
    if (inpPaciente) {
        inpPaciente.addEventListener("blur", () => {
            setTimeout(() => window.buscarCoincidenciaPacienteHospital("paciente"), 120);
        });
    }
};

setTimeout(() => {
    window.iniciarSensoresRadarDuplicados();
}, 900);

window.mostrarModalPacienteDuplicado = function (info) {
    return new Promise((resolve) => {
        let modal = document.getElementById("modal-paciente-duplicado");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "modal-paciente-duplicado";
            modal.className = "modal-overlay";
            modal.style.cssText = "z-index: 999999999; display: none;";
            modal.innerHTML = `
                <div class="modal-container dup-modal-box" style="width: 620px; max-width: 95vw; gap: 16px;">
                    <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 14px;">
                        <div style="display: flex; align-items: center; gap: 14px;">
                            <span id="dup-icono-header" class="material-icons-round icon" style="font-size: 38px; padding: 11px; border-radius: 50%;">swap_horiz</span>
                            <div>
                                <div class="badge-container" style="margin-bottom: 4px;">
                                    <span class="badge dup-badge-radar">RADAR CLÍNICO</span>
                                    <span id="dup-badge-motivo" class="badge dup-badge-motivo"></span>
                                </div>
                                <div id="dup-titulo-principal" style="font-size: 19px; font-weight: 900; color: var(--text-main); text-transform: uppercase;"></div>
                            </div>
                        </div>
                        <button type="button" id="dup-btn-cerrar-x" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 34px; height: 34px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                            <span class="material-icons-round">close</span>
                        </button>
                    </div>

                    <div id="dup-card-paciente" class="dup-card-paciente">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
                            <div>
                                <div style="font-size: 10.5px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px;">Paciente Detectado</div>
                                <div id="dup-nombre-paciente" style="font-size: 17px; font-weight: 900; color: var(--text-main); margin-top: 2px;"></div>
                            </div>
                            <span id="dup-pill-ubicacion" class="dup-pill-ubicacion"></span>
                        </div>

                        <div class="dup-grid-datos">
                            <div class="dup-dato-item">
                                <span class="material-icons-round">badge</span>
                                <div><small>RUT</small><b id="dup-rut"></b></div>
                            </div>
                            <div class="dup-dato-item">
                                <span class="material-icons-round">folder</span>
                                <div><small>N° Ficha</small><b id="dup-ficha"></b></div>
                            </div>
                            <div class="dup-dato-item" style="grid-column: 1 / -1;">
                                <span class="material-icons-round">medical_information</span>
                                <div><small>Diagnóstico</small><b id="dup-diagnostico"></b></div>
                            </div>
                            <div class="dup-dato-item" style="grid-column: 1 / -1;">
                                <span class="material-icons-round">vaccines</span>
                                <div><small>Historial Terapéutico</small><b id="dup-meds"></b></div>
                            </div>
                        </div>
                    </div>

                    <div id="dup-pregunta-box" class="dup-pregunta-box"></div>
                    <div id="dup-alerta-sobrescritura" class="dup-alerta-sobrescritura" style="display: none;"></div>

                    <div class="modal-actions" style="margin-top: 4px; gap: 12px;">
                        <button type="button" id="dup-btn-ignorar" class="btn-entendido" style="flex: 1;">
                            IGNORAR (OTRO PACIENTE)
                        </button>
                        <button type="button" id="dup-btn-confirmar" class="btn-validar" style="flex: 1.4; display: flex; align-items: center; justify-content: center; gap: 8px;">
                            <span class="material-icons-round" style="font-size: 18px;">move_up</span>
                            <span id="dup-txt-confirmar">SÍ, TRASLADAR CON HISTORIAL</span>
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const colorAcento = info.esTransito ? "var(--accent-red)" : "#ff9800";
        const bgIcono = info.esTransito ? "rgba(255,82,82,0.14)" : "rgba(255,152,0,0.14)";

        const icono = document.getElementById("dup-icono-header");
        icono.textContent = info.esTransito ? "transfer_within_a_station" : "local_hospital";
        icono.style.color = colorAcento;
        icono.style.background = bgIcono;

        const badgeMotivo = document.getElementById("dup-badge-motivo");
        badgeMotivo.textContent = `COINCIDENCIA POR ${info.motivoCoincidencia.toUpperCase()}`;
        badgeMotivo.style.background = colorAcento;
        badgeMotivo.style.color = info.esTransito ? "#ffffff" : "#000000";

        document.getElementById("dup-titulo-principal").textContent = info.esTransito
            ? "PACIENTE ENCONTRADO EN TRÁNSITO"
            : "PACIENTE YA HOSPITALIZADO";

        const card = document.getElementById("dup-card-paciente");
        card.style.borderLeftColor = colorAcento;

        document.getElementById("dup-nombre-paciente").textContent = info.nombre;

        const pillUb = document.getElementById("dup-pill-ubicacion");
        pillUb.textContent = info.ubicacionTexto;
        pillUb.className = "dup-pill-ubicacion " + (info.esTransito ? "modo-transito" : "modo-cama");

        document.getElementById("dup-rut").textContent = info.rutPlano;
        document.getElementById("dup-ficha").textContent = info.ficha;
        document.getElementById("dup-diagnostico").textContent = info.diagnostico;
        document.getElementById("dup-meds").textContent = `${info.cantMeds} fármaco(s) registrado(s)`;

        document.getElementById("dup-pregunta-box").innerHTML = `
            ¿Deseas ${info.esTransito ? "<b>rescatar</b>" : "<b>trasladar</b>"} a este paciente con <b>todo su historial de tratamientos</b> hacia
            <span class="dup-destino-highlight">${info.servicioActual} — ${info.camaActual}</span>?
        `;

        const alertaSob = document.getElementById("dup-alerta-sobrescritura");
        if (info.medsEnCamaActual > 0) {
            alertaSob.style.display = "flex";
            alertaSob.innerHTML = `<span class="material-icons-round" style="font-size:18px;">warning</span><span>Esta cama ya tiene <b>${info.medsEnCamaActual} medicamento(s)</b> digitado(s); al trasladar se cargará el historial que traía el paciente.</span>`;
        } else {
            alertaSob.style.display = "none";
        }

        document.getElementById("dup-txt-confirmar").textContent = info.esTransito
            ? "SÍ, RESCATAR CON HISTORIAL"
            : "SÍ, TRASLADAR CON HISTORIAL";

        const cerrarYResolver = (resultado) => {
            document.removeEventListener("keydown", onEsc);
            modal.classList.remove("show");
            setTimeout(() => {
                modal.style.display = "none";
                resolve(resultado);
            }, 220);
        };

        const onEsc = (e) => {
            if (e.key === "Escape") cerrarYResolver(false);
        };
        document.addEventListener("keydown", onEsc);

        document.getElementById("dup-btn-confirmar").onclick = () => cerrarYResolver(true);
        document.getElementById("dup-btn-ignorar").onclick = () => cerrarYResolver(false);
        document.getElementById("dup-btn-cerrar-x").onclick = () => cerrarYResolver(false);

        modal.style.display = "flex";
        void modal.offsetHeight;
        modal.classList.add("show");
    });
};

// ============================================================================
// 27. CONTROL DE PSICOTRÓPICOS (AMARILLO) Y ESTUPEFACIENTES (VERDE) + RECETAS
// ============================================================================
window.LISTA_PSICOTROPICOS_HEP = [
    "alprazolam",
    "clonazepam",
    "diazepam",
    "lorazepam",
    "midazolam"
];

window.LISTA_ESTUPEFACIENTES_HEP = [
    "fentanilo",
    "buprenorfina",
    "metadona",
    "morfina",
    "petidina",
    "ketamina",
    "fenobarbital",
    "metilfenidato",
    "remifentanilo"
];

window.detectarTipoControlado = function (nombreMedRaw) {
    const medNorm = window.quitarTildes((nombreMedRaw || "").toLowerCase().trim());
    if (!medNorm) return null;
    if (window.LISTA_ESTUPEFACIENTES_HEP.some(k => medNorm.includes(k))) return "ESTUPEFACIENTE";
    if (window.LISTA_PSICOTROPICOS_HEP.some(k => medNorm.includes(k))) return "PSICOTROPICO";
    return null;
};

window.obtenerFechaLocalISO = function (fechaObj = new Date()) {
    const y = fechaObj.getFullYear();
    const m = String(fechaObj.getMonth() + 1).padStart(2, "0");
    const d = String(fechaObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

window.calcularDiffDiasLocalISO = function (isoInicio, isoFin) {
    if (!isoInicio || !isoFin) return 0;
    const p1 = String(isoInicio).split("-").map(Number);
    const p2 = String(isoFin).split("-").map(Number);
    if (p1.length !== 3 || p2.length !== 3) return 0;
    const f1 = new Date(p1[0], p1[1] - 1, p1[2]);
    const f2 = new Date(p2[0], p2[1] - 1, p2[2]);
    const diff = Math.round((f2.getTime() - f1.getTime()) / 86400000);
    return isNaN(diff) ? 0 : Math.max(0, diff);
};

window.obtenerClaveControlado = function (rowId, medNombreRaw) {
    const medNorm = window.quitarTildes((medNombreRaw || "").toLowerCase().trim());
    return `CTRL|${rowId}|${medNorm}`;
};

window.obtenerRegistroControladoFila = function (rowId, medNombreRaw) {
    if (!window.medicamentosPendientes) return null;
    const claveExacta = window.obtenerClaveControlado(rowId, medNombreRaw);
    if (window.medicamentosPendientes[claveExacta]) return window.medicamentosPendientes[claveExacta];

    // Respaldo si cambió levemente el formato del nombre en la misma fila
    const prefijo = `CTRL|${rowId}|`;
    const keyEncontrada = Object.keys(window.medicamentosPendientes).find(k => k.startsWith(prefijo));
    if (keyEncontrada) {
        const reg = window.medicamentosPendientes[keyEncontrada];
        const tipoActual = window.detectarTipoControlado(medNombreRaw);
        if (reg && reg.tipoControlado === tipoActual) return reg;
    }
    return null;
};

window.limpiarRegistrosControladosFila = function (rowId) {
    if (!window.medicamentosPendientes) return;
    const prefijo = `CTRL|${rowId}|`;
    Object.keys(window.medicamentosPendientes).forEach(k => {
        if (k.startsWith(prefijo)) delete window.medicamentosPendientes[k];
    });
};

window.evaluarVigenciaControladoFila = function (rowId, medNombreRaw, colEvaluar = null) {
    const tipo = window.detectarTipoControlado(medNombreRaw);
    if (!tipo) return null;

    const colObj = colEvaluar !== null && colEvaluar !== undefined
        ? colEvaluar
        : (typeof window.obtenerColumnaDiaActivaGrilla === "function" ? window.obtenerColumnaDiaActivaGrilla() : 0);

    const reg = window.obtenerRegistroControladoFila(rowId, medNombreRaw);

    if (!reg) {
        return {
            tipo,
            estado: "SIN_REGISTRO",
            puedeDespachar: false,
            reg: null,
            colObj
        };
    }

    if (reg.estado === "CTRL_SIN_RECETA" || !reg.folio || !reg.diasReceta || reg.diasReceta <= 0) {
        return {
            tipo,
            estado: "SIN_RECETA",
            puedeDespachar: false,
            reg,
            colObj
        };
    }

    const hoyISO = window.obtenerFechaLocalISO();
    const colInicio = typeof reg.colInicio === "number" ? reg.colInicio : 0;
    const colDiff = Math.max(0, colObj - colInicio);
    const calDiff = window.calcularDiffDiasLocalISO(reg.fechaInicio, hoyISO);

    // Toma el mayor avance entre columnas de arrastre y días calendario reales desde la fecha de inicio
    const transcurridos = Math.max(colDiff, calDiff);
    const diaCurso = transcurridos + 1;
    const diasRestantesPostHoy = reg.diasReceta - diaCurso;
    const vencida = diaCurso > reg.diasReceta;

    return {
        tipo,
        estado: vencida ? "VENCIDA" : "VIGENTE",
        puedeDespachar: !vencida,
        diaCurso,
        diasReceta: reg.diasReceta,
        diasRestantesPostHoy: Math.max(0, diasRestantesPostHoy),
        esUltimoDia: !vencida && diasRestantesPostHoy === 0,
        folio: reg.folio,
        fechaInicio: reg.fechaInicio,
        reg,
        colObj
    };
};

// ============================================================================
// MODAL NATIVO DE RECETA CONTROLADA (PSICOTRÓPICO / ESTUPEFACIENTE)
// ============================================================================
window.abrirModalRecetaControlada = function (fila, opciones = {}) {
    if (!fila) return Promise.resolve(null);

    const rowId = fila.dataset.row;
    const inputs = fila.querySelectorAll("input");
    const medNombre = (inputs[0]?.value || "").trim();
    const tipo = window.detectarTipoControlado(medNombre);
    if (!tipo) return Promise.resolve(null);

    const colDestino = opciones.colDestino !== undefined && opciones.colDestino !== null
        ? opciones.colDestino
        : (typeof window.obtenerColumnaDiaActivaGrilla === "function" ? window.obtenerColumnaDiaActivaGrilla() : 0);

    const regPrevio = window.obtenerRegistroControladoFila(rowId, medNombre);
    const evActual = window.evaluarVigenciaControladoFila(rowId, medNombre, colDestino);
    const esRenovacion = opciones.esRenovacion === true || evActual?.estado === "VENCIDA";

    return new Promise((resolve) => {
        let modal = document.getElementById("modal-receta-controlada");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "modal-receta-controlada";
            modal.className = "modal-overlay";
            modal.style.cssText = "z-index: 999999999; display: none;";
            modal.innerHTML = `
                <div class="modal-container ctrl-modal-box" style="width: 580px; max-width: 95vw; gap: 15px;">
                    <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 12px;">
                        <div style="display: flex; align-items: center; gap: 13px;">
                            <span id="ctrl-icono-header" class="material-icons-round icon" style="font-size: 36px; padding: 10px; border-radius: 50%;">receipt_long</span>
                            <div>
                                <div class="badge-container" style="margin-bottom: 4px;">
                                    <span id="ctrl-badge-tipo" class="badge">CONTROLADO</span>
                                    <span id="ctrl-badge-sub" class="badge ctrl-badge-sub">RECETA RETENIDA / CHEQUE</span>
                                </div>
                                <div id="ctrl-titulo-med" style="font-size: 18px; font-weight: 900; color: var(--text-main); text-transform: uppercase;"></div>
                            </div>
                        </div>
                        <button type="button" id="ctrl-btn-cerrar-x" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 34px; height: 34px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                            <span class="material-icons-round">close</span>
                        </button>
                    </div>

                    <div id="ctrl-banner-aviso" class="ctrl-banner-aviso" style="display: none;"></div>

                    <div class="ctrl-form-panel">
                        <div style="display: grid; grid-template-columns: 1.3fr 1fr; gap: 12px;">
                            <div>
                                <label class="ctrl-lbl">N° de Folio de Receta *</label>
                                <input type="text" id="ctrl-input-folio" class="login-input" placeholder="Ej: 458921" autocomplete="off" style="margin: 0; padding: 10px 12px; font-size: 15px;">
                            </div>
                            <div>
                                <label class="ctrl-lbl">Vigencia (Días de Receta) *</label>
                                <input type="number" id="ctrl-input-dias" class="login-input" placeholder="Ej: 5" min="1" max="90" autocomplete="off" style="margin: 0; padding: 10px 12px; font-size: 15px;">
                            </div>
                        </div>

                        <div class="ctrl-atajos-dias">
                            <span style="font-size: 10.5px; font-weight: 800; color: var(--text-muted); text-transform: uppercase;">Días rápidos:</span>
                            <button type="button" data-dias="1">1d</button>
                            <button type="button" data-dias="3">3d</button>
                            <button type="button" data-dias="5">5d</button>
                            <button type="button" data-dias="7">7d</button>
                            <button type="button" data-dias="10">10d</button>
                            <button type="button" data-dias="15">15d</button>
                            <button type="button" data-dias="30">30d</button>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1.2fr; gap: 12px; align-items: center; margin-top: 4px;">
                            <div>
                                <label class="ctrl-lbl">Fecha de Inicio de Receta</label>
                                <input type="date" id="ctrl-input-fecha" class="login-input" style="margin: 0; padding: 8px 10px; font-size: 13px;">
                            </div>
                            <div id="ctrl-preview-vencimiento" class="ctrl-preview-vencimiento">
                                Ingrese la duración en días para proyectar el término de la receta.
                            </div>
                        </div>
                    </div>

                    <div class="modal-actions" style="margin-top: 4px; gap: 10px;">
                        <button type="button" id="ctrl-btn-sin-receta" class="btn-entendido ctrl-btn-sin-receta" style="flex: 1;">
                            🚫 NO TIENE RECETA
                        </button>
                        <button type="button" id="ctrl-btn-guardar" class="btn-validar" style="flex: 1.4; display: flex; align-items: center; justify-content: center; gap: 6px;">
                            <span class="material-icons-round" style="font-size: 18px;">verified</span>
                            <span id="ctrl-txt-guardar">REGISTRAR RECETA</span>
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const esEstup = tipo === "ESTUPEFACIENTE";
        const colorIcono = esEstup ? "#00c853" : "#eab308";
        const bgIcono = esEstup ? "rgba(0, 230, 118, 0.16)" : "rgba(250, 204, 21, 0.2)";

        const icono = document.getElementById("ctrl-icono-header");
        icono.style.color = colorIcono;
        icono.style.background = bgIcono;

        const badgeTipo = document.getElementById("ctrl-badge-tipo");
        badgeTipo.textContent = esEstup ? "ESTUPEFACIENTE" : "PSICOTRÓPICO";
        badgeTipo.style.background = esEstup ? "#16a34a" : "#eab308";
        badgeTipo.style.color = esEstup ? "#ffffff" : "#000000";

        const badgeSub = document.getElementById("ctrl-badge-sub");
        badgeSub.textContent = esRenovacion ? "RENOVACIÓN DE RECETA" : "CONTROL DE FOLIO Y VIGENCIA";

        document.getElementById("ctrl-titulo-med").textContent = medNombre;

        const banner = document.getElementById("ctrl-banner-aviso");
        if (evActual?.estado === "VENCIDA" && regPrevio?.folio) {
            banner.style.display = "block";
            banner.innerHTML = `⌛ <b>RECETA ANTERIOR VENCIDA:</b> El Folio <b>${regPrevio.folio}</b> (${regPrevio.diasReceta} días desde ${regPrevio.fechaInicio}) llegó a término. Ingrese el nuevo folio o marque <b>No tiene receta</b> para no despachar hoy.`;
        } else if (evActual?.estado === "SIN_RECETA") {
            banner.style.display = "block";
            banner.innerHTML = `🚫 <b>SIN RECETA REGISTRADA:</b> Mientras no se ingrese el folio de la receta retenida/cheque, el sistema no marcará unidades para el día de tratamiento.`;
        } else {
            banner.style.display = "none";
        }

        const inpFolio = document.getElementById("ctrl-input-folio");
        const inpDias = document.getElementById("ctrl-input-dias");
        const inpFecha = document.getElementById("ctrl-input-fecha");
        const preview = document.getElementById("ctrl-preview-vencimiento");

        const hoyISO = window.obtenerFechaLocalISO();
        inpFolio.value = (!esRenovacion && regPrevio?.folio) ? regPrevio.folio : "";
        inpDias.value = (!esRenovacion && regPrevio?.diasReceta) ? regPrevio.diasReceta : "";
        inpFecha.value = (!esRenovacion && regPrevio?.fechaInicio) ? regPrevio.fechaInicio : hoyISO;

        const actualizarPreview = () => {
            const dVal = parseInt(inpDias.value, 10);
            const fVal = inpFecha.value || hoyISO;
            if (!dVal || dVal <= 0) {
                preview.innerHTML = `Ingrese la duración en días para proyectar el término de la receta.`;
                return;
            }
            const partes = fVal.split("-").map(Number);
            const fechaFin = new Date(partes[0], partes[1] - 1, partes[2]);
            fechaFin.setDate(fechaFin.getDate() + (dVal - 1));
            const finStr = fechaFin.toLocaleDateString("es-CL");
            preview.innerHTML = `Rige desde <b>${new Date(partes[0], partes[1] - 1, partes[2]).toLocaleDateString("es-CL")}</b> por <b>${dVal} día(s)</b>.<br>Último día cubierto: <b>${finStr}</b>.`;
        };

        inpDias.oninput = actualizarPreview;
        inpFecha.onchange = actualizarPreview;
        actualizarPreview();

        modal.querySelectorAll(".ctrl-atajos-dias button").forEach(btnD => {
            btnD.onclick = () => {
                inpDias.value = btnD.dataset.dias;
                actualizarPreview();
                if (!inpFolio.value.trim()) inpFolio.focus();
            };
        });

        document.getElementById("ctrl-txt-guardar").textContent = esRenovacion
            ? "REGISTRAR NUEVA RECETA"
            : "REGISTRAR RECETA";

        const cerrarModalYResolver = (resultado) => {
            document.removeEventListener("keydown", onKeyCtrl);
            modal.classList.remove("show");
            setTimeout(() => {
                modal.style.display = "none";
                resolve(resultado);
            }, 200);
        };

        const guardarEstadoControlado = (registro) => {
            window.limpiarRegistrosControladosFila(rowId);
            const clave = window.obtenerClaveControlado(rowId, medNombre);
            window.medicamentosPendientes[clave] = registro;

            // Respaldo inmediato en localStorage
            const idCamaFallback = ((document.getElementById("servicio")?.value || "sin") + "_" + (document.getElementById("cama")?.value || "sincama")).toLowerCase().replace(/\s+/g, "_");
            const rutAct = document.getElementById("rut")?.value.trim() || idCamaFallback;
            localStorage.setItem("pendientes_" + rutAct, JSON.stringify(window.medicamentosPendientes));
            localStorage.setItem("pendientes_" + idCamaFallback, JSON.stringify(window.medicamentosPendientes));

            window.aplicarControladosEnGrilla();
            window.renderizarSidebarControlados();
            if (typeof window.programarAutoguardado === "function") window.programarAutoguardado();
        };

        const accionRegistrar = () => {
            const folio = inpFolio.value.trim().toUpperCase();
            const diasReceta = parseInt(inpDias.value, 10);
            const fechaInicio = inpFecha.value || hoyISO;

            if (!folio) {
                alert("⚠️ Ingrese el N° de Folio de la receta retenida / cheque (o presione 'No tiene receta').");
                inpFolio.focus();
                return;
            }
            if (isNaN(diasReceta) || diasReceta <= 0) {
                alert("⚠️ Ingrese por cuántos días está emitida la receta.");
                inpDias.focus();
                return;
            }

            const historialFolios = Array.isArray(regPrevio?.historialFolios) ? [...regPrevio.historialFolios] : [];
            if (regPrevio?.folio && regPrevio.folio !== folio) {
                historialFolios.push({
                    folio: regPrevio.folio,
                    diasReceta: regPrevio.diasReceta,
                    fechaInicio: regPrevio.fechaInicio
                });
            }

            const registroNuevo = {
                esRecetaControlada: true,
                tipoControlado: tipo,
                estado: "CTRL_VIGENTE",
                rowId: String(rowId),
                medicamento: medNombre,
                folio,
                diasReceta,
                fechaInicio,
                colInicio: colDestino,
                historialFolios
            };

            guardarEstadoControlado(registroNuevo);

            // Si no estamos dentro del modal de conciliación, recalcular hoy o saltar el cursor a Dosis
            if (!opciones.desdeConciliacion) {
                const celdaHoy = inputs[5 + colDestino];
                if (celdaHoy && celdaHoy.dataset.sinRecetaControlado === "true") {
                    delete celdaHoy.dataset.sinRecetaControlado;
                    delete celdaHoy.dataset.manual;
                    celdaHoy.placeholder = "";
                }
                if (inputs[3]?.value.trim()) {
                    inputs[3].dispatchEvent(new Event("change", { bubbles: true }));
                } else if (inputs[2]) {
                    setTimeout(() => inputs[2].focus(), 60);
                }
            }

            window.mostrarToastFarmacia(
                `<b>${medNombre}</b> · Folio <b>${folio}</b> registrado por <b>${diasReceta} día(s)</b>.`,
                esEstup ? "🟢 Receta Estupefaciente Registrada" : "🟡 Receta Psicotrópico Registrada"
            );
            cerrarModalYResolver({ accion: "REGISTRADA", registro: registroNuevo });
        };

        const accionSinReceta = () => {
            const registroSin = {
                esRecetaControlada: true,
                tipoControlado: tipo,
                estado: "CTRL_SIN_RECETA",
                rowId: String(rowId),
                medicamento: medNombre,
                folio: "",
                diasReceta: 0,
                fechaInicio: hoyISO,
                colInicio: colDestino,
                historialFolios: Array.isArray(regPrevio?.historialFolios) ? regPrevio.historialFolios : []
            };

            guardarEstadoControlado(registroSin);

            // Asegurar que no quede estampado el número en el día activo
            if (!opciones.desdeConciliacion) {
                const celdaHoy = inputs[5 + colDestino];
                if (celdaHoy) {
                    const btnCheck = celdaHoy.nextElementSibling;
                    if (!btnCheck || !btnCheck.classList.contains("ticked")) {
                        celdaHoy.value = "";
                        celdaHoy.placeholder = "S/R";
                        celdaHoy.dataset.sinRecetaControlado = "true";
                        celdaHoy.dataset.manual = "true";
                        window.syncCheckUI(celdaHoy);
                    }
                }
            }

            window.mostrarToastFarmacia(
                `<b>${medNombre}</b> marcado <b>Sin Receta</b>. No se estamparán unidades hasta ingresar el folio.`,
                "🚫 Receta Pendiente"
            );
            cerrarModalYResolver({ accion: "SIN_RECETA", registro: registroSin });
        };

        const onKeyCtrl = (e) => {
            if (e.key === "Escape") {
                if (!regPrevio) accionSinReceta();
                else cerrarModalYResolver({ accion: "CANCELADO" });
            } else if (e.key === "Enter" && (e.target === inpFolio || e.target === inpDias)) {
                e.preventDefault();
                if (e.target === inpFolio && !inpDias.value.trim()) {
                    inpDias.focus();
                } else {
                    accionRegistrar();
                }
            }
        };

        document.addEventListener("keydown", onKeyCtrl);
        document.getElementById("ctrl-btn-guardar").onclick = accionRegistrar;
        document.getElementById("ctrl-btn-sin-receta").onclick = accionSinReceta;
        document.getElementById("ctrl-btn-cerrar-x").onclick = () => {
            if (!regPrevio) accionSinReceta();
            else cerrarModalYResolver({ accion: "CANCELADO" });
        };

        modal.style.display = "flex";
        void modal.offsetHeight;
        modal.classList.add("show");
        setTimeout(() => inpFolio.focus(), 60);
    });
};

// ============================================================================
// PINTADO DE CELDAS EN GRILLA (AMARILLO PSICOTRÓPICO / VERDE ESTUPEFACIENTE)
// ============================================================================
window.aplicarControladosEnGrilla = function () {
    const colActiva = typeof window.obtenerColumnaDiaActivaGrilla === "function" ? window.obtenerColumnaDiaActivaGrilla() : 0;

    document.querySelectorAll("#grillaFila tr").forEach(fila => {
        const rowId = fila.dataset.row;
        const inputs = fila.querySelectorAll("input");
        const tdFarmaco = fila.children[0];
        if (!tdFarmaco || !inputs[0]) return;

        const medNombre = inputs[0].value.trim();
        const tipo = window.detectarTipoControlado(medNombre);

        // Limpiar estado visual previo
        tdFarmaco.classList.remove("celda-psicotropico", "celda-estupefaciente");
        const badgeExistente = tdFarmaco.querySelector(".btn-badge-controlado");

        if (!tipo) {
            if (badgeExistente) badgeExistente.remove();
            window.limpiarRegistrosControladosFila(rowId);
            for (let d = 5; d < inputs.length; d++) {
                if (inputs[d]?.dataset.sinRecetaControlado === "true") {
                    delete inputs[d].dataset.sinRecetaControlado;
                    inputs[d].placeholder = "";
                }
            }
            return;
        }

        // Aplicar color amarillo (psicotrópico) o verde (estupefaciente)
        tdFarmaco.classList.add(tipo === "ESTUPEFACIENTE" ? "celda-estupefaciente" : "celda-psicotropico");

        const ev = window.evaluarVigenciaControladoFila(rowId, medNombre, colActiva);
        let btnBadge = badgeExistente;
        if (!btnBadge) {
            btnBadge = document.createElement("button");
            btnBadge.type = "button";
            btnBadge.tabIndex = -1;
            btnBadge.className = "btn-badge-controlado";
            tdFarmaco.appendChild(btnBadge);
        }

        btnBadge.onclick = (e) => {
            e.stopPropagation();
            window.abrirModalRecetaControlada(fila, {
                colDestino: colActiva,
                esRenovacion: ev?.estado === "VENCIDA"
            });
        };

        if (ev?.estado === "VIGENTE") {
            const diasTxt = ev.esUltimoDia ? "Último día" : `${ev.diasRestantesPostHoy}d rest.`;
            btnBadge.textContent = `F:${ev.folio} · ${ev.diaCurso}/${ev.diasReceta}d`;
            btnBadge.className = `btn-badge-controlado ${ev.esUltimoDia ? "badge-ctrl-ultimo" : "badge-ctrl-ok"}`;
            btnBadge.title = `${tipo} · Folio ${ev.folio} · Día ${ev.diaCurso} de ${ev.diasReceta} (${diasTxt}). Clic para editar o renovar.`;

            const celdaHoy = inputs[5 + colActiva];
            if (celdaHoy && celdaHoy.dataset.sinRecetaControlado === "true") {
                delete celdaHoy.dataset.sinRecetaControlado;
                celdaHoy.placeholder = "";
            }
        } else if (ev?.estado === "VENCIDA") {
            btnBadge.textContent = "VENCIDA";
            btnBadge.className = "btn-badge-controlado badge-ctrl-alerta";
            btnBadge.title = `Receta Folio ${ev.folio} vencida (${ev.diasReceta} días cumplidos). Clic para ingresar nueva receta.`;
        } else {
            btnBadge.textContent = "SIN RECETA";
            btnBadge.className = "btn-badge-controlado badge-ctrl-alerta";
            btnBadge.title = `${tipo} sin folio registrado. Clic para ingresar receta retenida/cheque.`;

            const celdaHoy = inputs[5 + colActiva];
            if (celdaHoy) {
                const btnCheck = celdaHoy.nextElementSibling;
                if (!btnCheck || !btnCheck.classList.contains("ticked")) {
                    if (ev?.estado === "SIN_RECETA") {
                        celdaHoy.value = "";
                        celdaHoy.placeholder = "S/R";
                        celdaHoy.dataset.sinRecetaControlado = "true";
                        celdaHoy.dataset.manual = "true";
                        window.syncCheckUI(celdaHoy);
                    }
                }
            }
        }
    });
};

// ============================================================================
// PANEL LATERAL DE CONTROLADOS (TARJETAS CON FOLIO Y DÍAS RESTANTES)
// ============================================================================
window.renderizarSidebarControlados = function () {
    const contenedor = document.getElementById("sidebar-saldos-content");
    if (!contenedor) return;

    const prev = document.getElementById("panel-controlados-sidebar");
    if (prev) prev.remove();

    const colActiva = typeof window.obtenerColumnaDiaActivaGrilla === "function" ? window.obtenerColumnaDiaActivaGrilla() : 0;
    let htmlCards = "";
    let hayControlados = false;

    document.querySelectorAll("#grillaFila tr").forEach(fila => {
        const rowId = fila.dataset.row;
        const medNombre = (fila.querySelectorAll("input")[0]?.value || "").trim();
        const tipo = window.detectarTipoControlado(medNombre);
        if (!tipo) return;

        hayControlados = true;
        const ev = window.evaluarVigenciaControladoFila(rowId, medNombre, colActiva);
        const esEstup = tipo === "ESTUPEFACIENTE";
        const colorTipo = esEstup ? "#16a34a" : "#eab308";
        const textoTipoBadge = esEstup ? "ESTUPEFACIENTE" : "PSICOTRÓPICO";
        const txtColorTipoBadge = esEstup ? "#ffffff" : "#000000";

        let estadoHTML = "";
        let btnTexto = "EDITAR";
        let colorEstadoBorde = colorTipo;

        if (ev?.estado === "VIGENTE") {
            const alertaUltimo = ev.esUltimoDia
                ? `<span style="color:#ff9800; font-weight:900;">⚠️ Último día (solicitar nueva mañana)</span>`
                : `Quedan <b style="color: var(--accent-green);">${ev.diasRestantesPostHoy} día(s)</b> después de hoy`;
            estadoHTML = `
                <div style="font-size:11.5px; color:var(--text-main); margin-top:6px;">
                    Folio: <b style="color:var(--accent-blue);">${ev.folio}</b> · Día <b>${ev.diaCurso} de ${ev.diasReceta}</b>
                </div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${alertaUltimo}</div>
            `;
        } else if (ev?.estado === "VENCIDA") {
            colorEstadoBorde = "var(--accent-red)";
            btnTexto = "RENOVAR";
            estadoHTML = `
                <div style="font-size:11.5px; color:var(--accent-red); font-weight:900; margin-top:6px;">
                    ⌛ RECETA VENCIDA (Folio ${ev.folio} · ${ev.diasReceta}d)
                </div>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">No se marcarán unidades hasta renovar.</div>
            `;
        } else {
            colorEstadoBorde = "var(--accent-red)";
            btnTexto = "INGRESAR";
            estadoHTML = `
                <div style="font-size:11.5px; color:var(--accent-red); font-weight:900; margin-top:6px;">
                    🚫 SIN RECETA RETENIDA
                </div>
                <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">Despacho bloqueado hasta registrar folio.</div>
            `;
        }

        htmlCards += `
            <div class="nutricion-item ctrl-sidebar-card" style="border-left: 5px solid ${colorEstadoBorde}; display: block; margin-bottom: 12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <span class="nutricion-info" style="text-transform:uppercase;">${medNombre}</span>
                    <span class="badge" style="background:${colorTipo}; color:${txtColorTipoBadge}; font-size:9px; padding:3px 6px; border-radius:4px;">${textoTipoBadge}</span>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:8px;">
                    <div style="flex:1;">${estadoHTML}</div>
                    <button type="button" onclick="window.abrirModalRecetaControlada(document.querySelector('#grillaFila tr[data-row=\\'${rowId}\\']'))" style="background: rgba(64,196,255,0.16); color: var(--accent-blue); border: 1px solid var(--accent-blue); padding: 5px 9px; border-radius: 6px; font-size: 10px; font-weight: 900; cursor: pointer; flex-shrink:0;">
                        ${btnTexto}
                    </button>
                </div>
            </div>
        `;
    });

    if (hayControlados) {
        // Ocultar mensaje vacío de "Escriba un fármaco multidosis..." si estaba visible
        const placeholderVacio = Array.from(contenedor.children).find(el =>
            el.tagName === "DIV" && !el.id && el.textContent.includes("Escriba un fármaco multidosis")
        );
        if (placeholderVacio) placeholderVacio.style.display = "none";

        const divPanel = document.createElement("div");
        divPanel.id = "panel-controlados-sidebar";
        divPanel.innerHTML = htmlCards;

        const panelPend = document.getElementById("panel-pendientes");
        if (panelPend && panelPend.nextSibling) {
            contenedor.insertBefore(divPanel, panelPend.nextSibling);
        } else {
            contenedor.insertBefore(divPanel, contenedor.firstChild);
        }
    }
};

// ============================================================================
// INTEGRACIÓN CON CÁLCULO, ESCÁNER, LIMPIEZA Y ARRASTRE DE DÍAS (CONCILIACIÓN)
// ============================================================================

// 1. Bloquear cálculo automático de unidades si el controlado no tiene receta vigente
const _calcularDosisBaseControlados = window.calcularDosisFila;
window.calcularDosisFila = function (medTexto, viaTexto, dosisTexto, posoTexto, factorDias, rowId = null) {
    if (rowId !== null && rowId !== undefined) {
        const ev = window.evaluarVigenciaControladoFila(rowId, medTexto);
        if (ev && !ev.puedeDespachar) {
            return "";
        }
    }
    return _calcularDosisBaseControlados(medTexto, viaTexto, dosisTexto, posoTexto, factorDias, rowId);
};

// 2. Preservar registros CTRL| al correr escanearRestringidos y refrescar colores
const _escanearRestringidosBaseCtrl = window.escanearRestringidos;
window.escanearRestringidos = function (filaEditada = null) {
    const respaldoCtrl = {};
    if (window.medicamentosPendientes) {
        Object.keys(window.medicamentosPendientes).forEach(k => {
            if (k.startsWith("CTRL|") || window.medicamentosPendientes[k]?.esRecetaControlada) {
                respaldoCtrl[k] = window.medicamentosPendientes[k];
            }
        });
    }

    if (typeof _escanearRestringidosBaseCtrl === "function") {
        _escanearRestringidosBaseCtrl(filaEditada);
    }

    // Restaurar solo los registros de filas que siguen teniendo ese medicamento controlado
    document.querySelectorAll("#grillaFila tr").forEach(f => {
        const rId = f.dataset.row;
        const mTxt = (f.querySelectorAll("input")[0]?.value || "").trim();
        if (window.detectarTipoControlado(mTxt)) {
            const clave = window.obtenerClaveControlado(rId, mTxt);
            if (respaldoCtrl[clave]) {
                window.medicamentosPendientes[clave] = respaldoCtrl[clave];
            } else {
                const prefijo = `CTRL|${rId}|`;
                const kAlt = Object.keys(respaldoCtrl).find(k => k.startsWith(prefijo));
                if (kAlt) window.medicamentosPendientes[clave] = respaldoCtrl[kAlt];
            }
        }
    });

    window.aplicarControladosEnGrilla();
    window.renderizarSidebarControlados();
};

// 3. Mantener actualizado el panel lateral de controlados cada vez que se refresca el sidebar
const _actualizarSidebarPendBaseCtrl = window.actualizarSidebarPendientes;
window.actualizarSidebarPendientes = function () {
    if (typeof _actualizarSidebarPendBaseCtrl === "function") {
        _actualizarSidebarPendBaseCtrl();
    }
    window.renderizarSidebarControlados();
};

// 4. Limpiar clases y badges de controlados al vaciar o cambiar cama
const _limpiarPerfilBaseCtrl = window.limpiarFormularioPerfil;
window.limpiarFormularioPerfil = function () {
    if (typeof _limpiarPerfilBaseCtrl === "function") {
        _limpiarPerfilBaseCtrl();
    }
    document.querySelectorAll("#grillaFila td.celda-psicotropico, #grillaFila td.celda-estupefaciente").forEach(td => {
        td.classList.remove("celda-psicotropico", "celda-estupefaciente");
    });
    document.querySelectorAll("#grillaFila .btn-badge-controlado").forEach(b => b.remove());
    document.querySelectorAll("#grillaFila td.cell-day input").forEach(inp => {
        delete inp.dataset.sinRecetaControlado;
        inp.placeholder = "";
    });
};

// 5. Disparar el modal de receta inmediatamente al digitar/seleccionar un controlado
document.getElementById("grillaFila")?.addEventListener("change", function (e) {
    if (window.isCargandoPerfil) return;
    const inp = e.target;
    if (!inp || inp.tagName !== "INPUT") return;

    const fila = inp.closest("tr");
    if (!fila) return;
    const listId = inp.getAttribute("data-lista");

    if (listId === "nombres") {
        const medNombre = inp.value.trim();
        const tipo = window.detectarTipoControlado(medNombre);
        const rowId = fila.dataset.row;

        window.aplicarControladosEnGrilla();
        window.renderizarSidebarControlados();

        if (tipo) {
            const regExistente = window.obtenerRegistroControladoFila(rowId, medNombre);
            const modalAbierto = document.getElementById("modal-receta-controlada")?.classList.contains("show");
            if (!regExistente && !modalAbierto) {
                setTimeout(() => {
                    window.abrirModalRecetaControlada(fila);
                }, 90);
            }
        }
    } else if (listId === "dosis" || listId === "posologias") {
        window.aplicarControladosEnGrilla();
    }
});

// 6. Integración completa con el Arrastre de Días (Modal de Conciliación Activa ▶)
const _abrirModalConciliacionBaseCtrl = window.abrirModalConciliacionDia;
window.abrirModalConciliacionDia = function (colIndex, fechaFormateada) {
    if (typeof _abrirModalConciliacionBaseCtrl === "function") {
        _abrirModalConciliacionBaseCtrl(colIndex, fechaFormateada);
    }

    const diasADespachar = typeof window.obtenerFactorDespachoActivo === "function" ? window.obtenerFactorDespachoActivo() : 1;

    document.querySelectorAll("#lista-farmacos-conciliacion .item-conciliacion").forEach(item => {
        const rowId = item.dataset.rowId;
        const filaReal = document.querySelector(`#grillaFila tr[data-row="${rowId}"]`);
        if (!filaReal) return;

        const inputs = filaReal.querySelectorAll("input");
        const medRaw = inputs[0]?.value.trim() || "";
        const tipo = window.detectarTipoControlado(medRaw);
        if (!tipo) return;

        const esEstup = tipo === "ESTUPEFACIENTE";
        item.style.borderLeft = `5px solid ${esEstup ? "#16a34a" : "#eab308"}`;

        const actualizarFilaConcilControlado = () => {
            const ev = window.evaluarVigenciaControladoFila(rowId, medRaw, colIndex);
            const inputHoy = item.querySelector(".input-hoy-concil");
            const esquemaDiv = item.querySelector(".med-esquema-concil");
            const colAccion = item.children[3];

            const viaT = inputs[1]?.value.trim() || "";
            const dosT = inputs[2]?.value.trim() || "";
            const posT = inputs[3]?.value.trim() || "";
            const esquemaBase = [viaT, dosT, posT].filter(Boolean).join(" · ");
            const calculoReal = _calcularDosisBaseControlados(medRaw, viaT, dosT, posT, diasADespachar, null) || "1";

            if (ev?.estado === "VIGENTE") {
                delete item.dataset.controladoBloqueado;
                item.classList.remove("estado-omitido");
                if (inputHoy) {
                    inputHoy.disabled = false;
                    if (!inputHoy.value || inputHoy.value === "S/I" || inputHoy.value === "S/R") {
                        inputHoy.value = calculoReal;
                    }
                    item.dataset.sugerenciaOriginal = calculoReal;
                }
                const notaDias = ev.esUltimoDia
                    ? `<span style="color:#ff9800; font-weight:900;">⚠️ ÚLTIMO DÍA · Folio ${ev.folio} (${ev.diaCurso}/${ev.diasReceta}d)</span>`
                    : `<span style="color:${esEstup ? '#16a34a' : '#d97706'}; font-weight:800;">${esEstup ? '🟢' : '🟡'} Folio ${ev.folio} · Día ${ev.diaCurso}/${ev.diasReceta} (Quedan ${ev.diasRestantesPostHoy}d)</span>`;
                if (esquemaDiv) esquemaDiv.innerHTML = `${esquemaBase} · ${notaDias}`;

                if (colAccion) {
                    colAccion.innerHTML = `
                        <button type="button" class="btn-toggle-estado-concil" onclick="window.toggleEstadoFilaConciliacion(this)">
                            SIN INDICACIÓN
                        </button>
                    `;
                }
            } else {
                // VENCIDA o SIN RECETA -> Bloquear despacho y ofrecer botón directo para ingresar nueva receta
                item.dataset.controladoBloqueado = "true";
                item.classList.add("estado-omitido");
                if (inputHoy) {
                    inputHoy.value = "S/R";
                    inputHoy.disabled = true;
                }

                const msgAlerta = ev?.estado === "VENCIDA"
                    ? `<span style="color:var(--accent-red); font-weight:900;">⌛ RECETA VENCIDA (Folio ${ev.folio} cumplió ${ev.diasReceta}/${ev.diasReceta}d) — Solicitar nueva</span>`
                    : `<span style="color:var(--accent-red); font-weight:900;">🚫 SIN RECETA RETENIDA — No se despachará hoy</span>`;
                if (esquemaDiv) esquemaDiv.innerHTML = `${esquemaBase} · ${msgAlerta}`;

                if (colAccion) {
                    colAccion.innerHTML = `
                        <button type="button" class="btn-nueva-receta-concil">
                            📝 ${ev?.estado === "VENCIDA" ? "NUEVA RECETA" : "INGRESAR RECETA"}
                        </button>
                    `;
                    colAccion.querySelector(".btn-nueva-receta-concil").onclick = async () => {
                        const res = await window.abrirModalRecetaControlada(filaReal, {
                            colDestino: colIndex,
                            esRenovacion: ev?.estado === "VENCIDA",
                            desdeConciliacion: true
                        });
                        if (res && res.accion === "REGISTRADA") {
                            actualizarFilaConcilControlado();
                        }
                    };
                }
            }
        };

        actualizarFilaConcilControlado();
    });
};

const _confirmarConciliacionBaseCtrl = window.confirmarConciliacionDia;
window.confirmarConciliacionDia = function () {
    const colIndex = window.columnaConciliacionDestino;
    const filasBloqueadasSinReceta = Array.from(
        document.querySelectorAll('#lista-farmacos-conciliacion .item-conciliacion[data-controlado-bloqueado="true"]')
    ).map(el => el.dataset.rowId);

    if (typeof _confirmarConciliacionBaseCtrl === "function") {
        _confirmarConciliacionBaseCtrl();
    }

    // Dejar en blanco (sin número ni S/I) los controlados que quedaron sin receta en el arrastre
    if (colIndex !== null && colIndex !== undefined && filasBloqueadasSinReceta.length > 0) {
        filasBloqueadasSinReceta.forEach(rId => {
            const filaReal = document.querySelector(`#grillaFila tr[data-row="${rId}"]`);
            if (!filaReal) return;
            const celdaHoy = filaReal.querySelectorAll("input")[5 + colIndex];
            if (celdaHoy) {
                celdaHoy.value = "";
                celdaHoy.placeholder = "S/R";
                celdaHoy.dataset.sinRecetaControlado = "true";
                celdaHoy.dataset.manual = "true";
                window.syncCheckUI(celdaHoy);
            }
        });
    }

    window.aplicarControladosEnGrilla();
    window.renderizarSidebarControlados();
    if (typeof window.programarAutoguardado === "function") window.programarAutoguardado();
};

// ============================================================================
// 28. REPOSICIÓN DE MULTIDOSIS Y AUDITORÍA DE MÚLTIPLES DESPACHOS (EXCLUSIVO QF)
// ============================================================================
window.MOTIVOS_INCIDENCIA_MULTIDOSIS = [
    "Extravío en servicio clínico",
    "Agotado antes de tiempo",
    "Rotura / Derrame / Falla de envase",
    "Traslado de servicio sin medicamento",
    "Contaminación / Cambio de circuito",
    "Error de almacenamiento o cadena de frío",
    "Otro motivo"
];

window.cacheAuditoriaMultidosis = [];

window.obtenerLlaveSaldosMultidosis = function () {
    const rut = document.getElementById("rut")?.value.trim();
    if (rut) return rut;
    const serv = document.getElementById("servicio")?.value || "sin_servicio";
    const cam = document.getElementById("cama")?.value || "sin_cama";
    return serv + "_" + cam;
};

// ----------------------------------------------------------------------------
// A. MODAL OPERATIVO DE REPOSICIÓN / INCIDENCIA (PANEL DE CONTROL MULTIDOSIS)
// ----------------------------------------------------------------------------
window.abrirModalIncidenciaMultidosis = function (claveCodificada) {
    if (window.isModoHistorico) return;
    const clave = decodeURIComponent(claveCodificada || "");
    const meta = window._metaMultidosisActivos?.[clave];
    if (!meta) return;

    const fila = document.querySelector(`#grillaFila tr[data-row="${meta.rowId}"]`);
    if (!fila) return;

    const servicioActual = (document.getElementById("servicio")?.value || "").trim().toUpperCase();
    const camaActual = (document.getElementById("cama")?.value || "").trim();
    const pacienteActual = (document.getElementById("paciente")?.value || "PACIENTE SIN NOMBRE").trim().toUpperCase();
    const listaServicios = (window.datosGlobales?.servicios?.length > 0) ? window.datosGlobales.servicios : window.LISTA_SERVICIOS_BASE;

    let modal = document.getElementById("modal-incidencia-multidosis");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-incidencia-multidosis";
        modal.className = "modal-overlay";
        modal.style.cssText = "z-index: 999999999; display: none;";
        modal.innerHTML = `
            <div class="modal-container inc-modal-box" style="width: 620px; max-width: 95vw; gap: 14px;">
                <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 13px;">
                        <span class="material-icons-round icon" style="color: #ff9800; font-size: 36px; background: rgba(255,152,0,0.16); padding: 10px; border-radius: 50%;">report_problem</span>
                        <div>
                            <div class="badge-container" style="margin-bottom: 4px;">
                                <span class="badge" style="background: #ff9800; color: #000;">REPOSICIÓN MULTIDOSIS</span>
                                <span class="badge inc-badge-auditoria">REGISTRO AUDITORÍA QF</span>
                            </div>
                            <div id="inc-titulo-med" style="font-size: 18px; font-weight: 900; color: var(--text-main); text-transform: uppercase;"></div>
                        </div>
                    </div>
                    <button type="button" onclick="window.cerrarModalIncidenciaMultidosis()" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 34px; height: 34px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>

                <div id="inc-resumen-saldo" class="inc-resumen-saldo"></div>

                <div class="inc-form-panel">
                    <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 12px;">
                        <div>
                            <label class="inc-lbl">1. Motivo de la Reposición *</label>
                            <select id="inc-select-motivo" class="login-input" style="margin: 0; padding: 9px 10px; font-size: 13px; text-align: left; cursor: pointer;"></select>
                        </div>
                        <div>
                            <label class="inc-lbl">2. Servicio Responsable *</label>
                            <select id="inc-select-servicio" class="login-input" style="margin: 0; padding: 9px 10px; font-size: 13px; text-align: left; cursor: pointer;"></select>
                        </div>
                    </div>

                    <div>
                        <label class="inc-lbl">3. Funcionario que solicita la reposición en sala *</label>
                        <input type="text" id="inc-input-solicitante" class="login-input" placeholder="Ej: EU Camila Rojas / TENS Juan Pérez" autocomplete="off" style="margin: 0; padding: 9px 12px; font-size: 13px; text-align: left;">
                    </div>

                    <div>
                        <label class="inc-lbl">4. Explicación / Detalle para Auditoría QF *</label>
                        <textarea id="inc-input-explicacion" class="login-input" rows="3" placeholder="Ej: Enfermera indica que el inhalador se extravió durante el traslado desde Urgencia / frasco se quebró al administrarlo..." style="margin: 0; padding: 9px 12px; font-size: 13px; text-align: left; resize: vertical; font-family: inherit;"></textarea>
                    </div>
                </div>

                <div style="font-size: 11.5px; color: var(--text-muted); line-height: 1.45; padding: 0 2px;">
                    ℹ️ Al confirmar, se restablecerá el saldo anterior a <b>0</b>, se marcará nuevamente el despacho del envase en el día activo y quedará registrado en el <b>Informe de Múltiples Despachos</b> (visible exclusivamente para Químicos Farmacéuticos).
                </div>

                <div class="modal-actions" style="margin-top: 2px; gap: 12px;">
                    <button type="button" class="btn-entendido" style="flex: 1;" onclick="window.cerrarModalIncidenciaMultidosis()">CANCELAR</button>
                    <button type="button" id="inc-btn-confirmar" class="btn-validar" style="flex: 1.5; background: linear-gradient(135deg, #ff9800, #f57c00); color: #000; display: flex; align-items: center; justify-content: center; gap: 6px;">
                        <span class="material-icons-round" style="font-size: 18px;">restart_alt</span>
                        REPONER ENVASE Y REGISTRAR
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    document.getElementById("inc-titulo-med").textContent = meta.medicamento;

    const selMotivo = document.getElementById("inc-select-motivo");
    selMotivo.innerHTML = window.MOTIVOS_INCIDENCIA_MULTIDOSIS
        .map(m => `<option value="${m}">${m}</option>`).join("");

    const selServicio = document.getElementById("inc-select-servicio");
    selServicio.innerHTML = listaServicios
        .map(s => `<option value="${s.toUpperCase()}" ${s.toUpperCase() === servicioActual ? "selected" : ""}>${s.toUpperCase()}</option>`).join("");

    const inpSolic = document.getElementById("inc-input-solicitante");
    const inpExpl = document.getElementById("inc-input-explicacion");
    inpSolic.value = "";
    inpExpl.value = "";

    const saldoTeoricoMostrar = meta.saldoPrevio > 0 ? meta.saldoPrevio : meta.balanceActual;
    const cantReponerTxt = meta.esCajaComprimidos ? `${meta.capacidad} comp. (1 caja)` : `1 envase (${meta.capacidad} ${meta.unidad})`;

    document.getElementById("inc-resumen-saldo").innerHTML = `
        <div><b>Paciente:</b> ${pacienteActual} (${servicioActual} — ${camaActual})</div>
        <div style="margin-top: 4px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
            <span>Saldo teórico previo: <b style="color: var(--accent-red);">${saldoTeoricoMostrar} ${meta.unidad}</b></span>
            <span>Nuevo despacho a marcar: <b style="color: var(--accent-green);">${cantReponerTxt}</b></span>
        </div>
    `;

    const btnConfirmar = document.getElementById("inc-btn-confirmar");
    btnConfirmar.disabled = false;
    btnConfirmar.onclick = async () => {
        const motivo = selMotivo.value;
        const servicioResponsable = selServicio.value;
        const solicitadoPor = inpSolic.value.trim();
        const explicacion = inpExpl.value.trim();

        if (!solicitadoPor) {
            alert("⚠️ Ingrese el nombre del funcionario que solicita la reposición en el servicio.");
            inpSolic.focus();
            return;
        }
        if (explicacion.length < 5) {
            alert("⚠️ Ingrese una explicación breve del motivo de la reposición para la auditoría de Farmacia.");
            inpExpl.focus();
            return;
        }

        btnConfirmar.disabled = true;
        const htmlPrev = btnConfirmar.innerHTML;
        btnConfirmar.innerHTML = `<span class="material-icons-round" style="font-size: 18px; animation: spin 1.2s linear infinite;">sync</span> REGISTRANDO...`;

        try {
            await window.ejecutarReposicionMultidosis(meta, fila, {
                motivo,
                servicioResponsable,
                solicitadoPor,
                explicacion,
                saldoTeoricoPerdido: saldoTeoricoMostrar
            });
            window.cerrarModalIncidenciaMultidosis();
        } catch (err) {
            alert("❌ Error al registrar la reposición: " + err.message);
        } finally {
            btnConfirmar.disabled = false;
            btnConfirmar.innerHTML = htmlPrev;
        }
    };

    modal.style.display = "flex";
    void modal.offsetHeight;
    modal.classList.add("show");
    setTimeout(() => inpSolic.focus(), 60);
};

window.cerrarModalIncidenciaMultidosis = function () {
    const modal = document.getElementById("modal-incidencia-multidosis");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 220);
};

window.ejecutarReposicionMultidosis = async function (meta, fila, datosIncidencia) {
    const inputs = fila.querySelectorAll("input");
    const colActiva = typeof window.obtenerColumnaDiaActivaGrilla === "function"
        ? window.obtenerColumnaDiaActivaGrilla()
        : meta.colActiva;
    const celdaHoy = inputs[5 + colActiva];

    const unidadIncremento = meta.esCajaComprimidos ? meta.capacidad : 1;

    // 1. Resetear el saldo previo guardado localmente a 0
    const llaveSaldos = window.obtenerLlaveSaldosMultidosis();
    const saldos = JSON.parse(localStorage.getItem("saldos_" + llaveSaldos)) || {};
    saldos[meta.clave] = 0;
    localStorage.setItem("saldos_" + llaveSaldos, JSON.stringify(saldos));

    // 2. Actualizar la celda del día activo
    if (celdaHoy) {
        const rawHoy = celdaHoy.value.replace("✓", "").trim().toUpperCase();
        const numHoy = parseFloat(rawHoy.replace(",", "."));
        const btnCheck = celdaHoy.nextElementSibling;
        if (btnCheck && btnCheck.classList.contains("ticked")) {
            btnCheck.classList.remove("ticked");
        }

        if (!isNaN(numHoy) && numHoy > 0) {
            // Ya se había entregado un envase hoy mismo -> sumar reposición y descontar el extraviado del saldo
            const perdidasPrev = parseFloat(celdaHoy.dataset.unidadesPerdidas || "0") || 0;
            celdaHoy.dataset.unidadesPerdidas = String(perdidasPrev + unidadIncremento);
            celdaHoy.value = String(numHoy + unidadIncremento);
            celdaHoy.dataset.manual = "true";
            celdaHoy.style.color = "#ff9800";
            celdaHoy.style.fontWeight = "900";
            celdaHoy.title = `Incluye reposición (${datosIncidencia.motivo})`;
            window.syncCheckUI(celdaHoy);
        } else {
            // La celda tenía "T", "S/I", "-" o vacía -> liberar para que estampe 1 (o 30) y recalcule saldo limpio
            delete celdaHoy.dataset.manual;
            delete celdaHoy.dataset.omitidoConciliacion;
            delete celdaHoy.dataset.unidadesPerdidas;
            celdaHoy.value = "";
            window.syncCheckUI(celdaHoy);
        }
    }

    // 3. Recalcular saldos y sidebar al instante
    window.actualizarSaldosYSidebar();
    window.programarAutoguardado();

    // 4. Guardar registro de auditoría en Firestore (colección exclusiva de auditoría QF)
    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const ahora = new Date();
    const idReg = `REP_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const fechaISO = typeof window.obtenerFechaLocalISO === "function"
        ? window.obtenerFechaLocalISO(ahora)
        : ahora.toISOString().split("T")[0];
    const fechaHoraDisplay = `${ahora.toLocaleDateString("es-CL")} ${ahora.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}`;

    const rutPlano = (document.getElementById("rut")?.value || "").trim();
    const registroAuditoria = {
        id: idReg,
        timestamp: Date.now(),
        fechaISO,
        fechaHoraDisplay,
        servicioResponsable: datosIncidencia.servicioResponsable,
        servicioActualPaciente: (document.getElementById("servicio")?.value || "").trim().toUpperCase(),
        cama: (document.getElementById("cama")?.value || "").trim(),
        paciente: (document.getElementById("paciente")?.value || "PACIENTE SIN NOMBRE").trim().toUpperCase(),
        ficha: (document.getElementById("ficha")?.value || "").trim(),
        rut_Vault: window.cifrarDatoSensible(rutPlano),
        medicamento: meta.medicamento,
        claveMultidosis: meta.clave,
        unidadesRepuestas: unidadIncremento,
        unidadDespacho: meta.esCajaComprimidos ? `comp. (1 caja)` : `envase`,
        saldoTeoricoPerdido: datosIncidencia.saldoTeoricoPerdido,
        unidadSaldo: meta.unidad,
        motivo: datosIncidencia.motivo,
        solicitadoPor: datosIncidencia.solicitadoPor,
        explicacion: datosIncidencia.explicacion,
        registradoPorNombre: usuario.nombre || "Farmacia",
        registradoPorRol: usuario.rol || "Clínico"
    };

    await setDoc(doc(window.db, "auditoria_multidosis", idReg), registroAuditoria);

    window.mostrarToastFarmacia(
        `<b>${meta.medicamento}</b> repuesto (+${unidadIncremento}) y registrado en auditoría por <b>${datosIncidencia.motivo}</b>.`,
        "🔄 Reposición Multidosis Aplicada"
    );
};

// ----------------------------------------------------------------------------
// B. BOTÓN EN MENÚ DE INICIO Y PANEL DE AUDITORÍA (EXCLUSIVO QUÍMICO FARMACÉUTICO)
// ----------------------------------------------------------------------------
window.actualizarBotonAuditoriaMenuInicioQF = async function () {
    const pasoServicio = document.getElementById("loginStepService");
    if (!pasoServicio) return;

    const esQF = typeof window.esUsuarioRolQF === "function" ? window.esUsuarioRolQF() : false;
    let wrapper = document.getElementById("wrapper-btn-auditoria-qf");

    if (!esQF) {
        if (wrapper) wrapper.style.display = "none";
        return;
    }

    if (!wrapper) {
        wrapper = document.createElement("div");
        wrapper.id = "wrapper-btn-auditoria-qf";
        wrapper.style.cssText = "margin-top: 12px;";
        wrapper.innerHTML = `
            <button type="button" id="btnAuditoriaMultidosisQF" onclick="window.abrirModalAuditoriaMultidosisQF()"
                style="width: 100%; padding: 11px 14px; border-radius: 10px; border: 1.5px solid #ff9800; background: rgba(255, 152, 0, 0.14); color: #ffab00; font-weight: 900; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; letter-spacing: 0.4px;">
                <span class="material-icons-round" style="font-size: 18px;">assessment</span>
                <span>AUDITORÍA MÚLTIPLES DESPACHOS (QF)</span>
                <span id="badge-count-auditoria-qf" style="display: none; background: #ff9800; color: #000; font-size: 10px; font-weight: 900; padding: 2px 7px; border-radius: 12px;">0</span>
            </button>
        `;
        pasoServicio.appendChild(wrapper);
    }

    wrapper.style.display = "block";

    // Actualizar contador silencioso para el QF
    try {
        if (window.db) {
            const snap = await getDocs(collection(window.db, "auditoria_multidosis"));
            const badge = document.getElementById("badge-count-auditoria-qf");
            if (badge) {
                if (snap.size > 0) {
                    badge.textContent = snap.size;
                    badge.style.display = "inline-block";
                } else {
                    badge.style.display = "none";
                }
            }
        }
    } catch (e) { }
};

window.abrirModalAuditoriaMultidosisQF = async function () {
    if (typeof window.esUsuarioRolQF !== "function" || !window.esUsuarioRolQF()) {
        alert("🔒 ACCESO EXCLUSIVO\n\nEste panel de auditoría es visible únicamente para profesionales con rol Químico Farmacéutico.");
        return;
    }

    let modal = document.getElementById("modal-auditoria-multidosis");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-auditoria-multidosis";
        modal.className = "modal-overlay";
        modal.style.cssText = "z-index: 999999999; display: none;";
        modal.innerHTML = `
            <div class="modal-container aud-modal-box" style="width: 980px; max-width: 96vw; max-height: 92vh; display: flex; flex-direction: column; gap: 12px;">
                <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span class="material-icons-round icon" style="color: #ff9800; font-size: 38px; background: rgba(255,152,0,0.14); padding: 10px; border-radius: 50%;">assessment</span>
                        <div>
                            <div class="badge-container" style="margin-bottom: 3px;">
                                <span class="badge" style="background: #ff9800; color: #000;">EXCLUSIVO QUÍMICO FARMACÉUTICO</span>
                            </div>
                            <div style="font-size: 19px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">
                                AUDITORÍA DE MÚLTIPLES DESPACHOS (MULTIDOSIS)
                            </div>
                            <div style="color: var(--text-muted); font-size: 12px; margin-top: 2px;">
                                Registro de reposiciones por extravío, agotamiento anticipado o incidencias por servicio clínico.
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="window.cerrarModalAuditoriaMultidosisQF()" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>

                <!-- Filtros -->
                <div class="aud-filtros-bar">
                    <select id="aud-filtro-servicio" class="login-input" style="margin: 0; padding: 7px 10px; font-size: 12px; width: auto;" onchange="window.renderizarTablaAuditoriaQF()"></select>
                    <select id="aud-filtro-motivo" class="login-input" style="margin: 0; padding: 7px 10px; font-size: 12px; width: auto;" onchange="window.renderizarTablaAuditoriaQF()"></select>
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="font-size: 10.5px; font-weight: 800; color: var(--text-muted);">DESDE:</span>
                        <input type="date" id="aud-filtro-desde" class="login-input" style="margin: 0; padding: 6px 8px; font-size: 11.5px; width: auto;" onchange="window.renderizarTablaAuditoriaQF()">
                    </div>
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="font-size: 10.5px; font-weight: 800; color: var(--text-muted);">HASTA:</span>
                        <input type="date" id="aud-filtro-hasta" class="login-input" style="margin: 0; padding: 6px 8px; font-size: 11.5px; width: auto;" onchange="window.renderizarTablaAuditoriaQF()">
                    </div>
                    <input type="text" id="aud-filtro-texto" class="login-input" placeholder="🔍 Fármaco, solicitante, paciente o explicación..." style="margin: 0; padding: 7px 12px; font-size: 12px; flex: 1; min-width: 180px; text-align: left;" oninput="window.renderizarTablaAuditoriaQF()">
                </div>

                <!-- KPIs dinámicos -->
                <div id="aud-kpis-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;"></div>

                <!-- Tabla de registros -->
                <div id="aud-contenedor-tabla" style="flex: 1; overflow-y: auto; max-height: 390px; border: 1px solid var(--glass-border); border-radius: 12px; background: rgba(0,0,0,0.12);"></div>

                <div class="modal-actions" style="margin-top: 4px; justify-content: space-between; gap: 10px;">
                    <button type="button" class="btn-entendido" style="flex: 0.6;" onclick="window.cerrarModalAuditoriaMultidosisQF()">CERRAR</button>
                    <button type="button" class="btn-entendido" style="flex: 1; border-color: var(--accent-green); color: var(--accent-green); display: flex; align-items: center; justify-content: center; gap: 6px;" onclick="window.exportarCSVAuditoriaMultidosisQF()">
                        <span class="material-icons-round" style="font-size: 18px;">download</span>
                        EXPORTAR EXCEL (CSV)
                    </button>
                    <button type="button" class="btn-validar" style="flex: 1.4; background: linear-gradient(135deg, #ff9800, #f57c00); color: #000; font-weight: 900; display: flex; align-items: center; justify-content: center; gap: 6px;" onclick="window.imprimirInformeAuditoriaMultidosisQF()">
                        <span class="material-icons-round" style="font-size: 18px;">print</span>
                        GENERAR INFORME DE AUDITORÍA (PDF)
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    const listaServicios = (window.datosGlobales?.servicios?.length > 0) ? window.datosGlobales.servicios : window.LISTA_SERVICIOS_BASE;
    document.getElementById("aud-filtro-servicio").innerHTML =
        `<option value="">Todos los servicios</option>` +
        listaServicios.map(s => `<option value="${s.toUpperCase()}">${s.toUpperCase()}</option>`).join("");

    document.getElementById("aud-filtro-motivo").innerHTML =
        `<option value="">Todos los motivos</option>` +
        window.MOTIVOS_INCIDENCIA_MULTIDOSIS.map(m => `<option value="${m}">${m}</option>`).join("");

    document.getElementById("aud-filtro-desde").value = "";
    document.getElementById("aud-filtro-hasta").value = "";
    document.getElementById("aud-filtro-texto").value = "";

    const contTabla = document.getElementById("aud-contenedor-tabla");
    contTabla.innerHTML = `<div style="text-align:center; padding:45px; color:var(--text-muted); font-size:13px;"><span class="material-icons-round" style="font-size:34px; animation:spin 1.5s linear infinite; display:block; margin-bottom:8px;">sync</span>Cargando registros de auditoría desde Firestore...</div>`;

    modal.style.display = "flex";
    void modal.offsetHeight;
    modal.classList.add("show");

    try {
        const snap = await getDocs(collection(window.db, "auditoria_multidosis"));
        const lista = [];
        snap.forEach(docSnap => {
            const d = docSnap.data();
            d.id = docSnap.id;
            lista.push(d);
        });
        lista.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        window.cacheAuditoriaMultidosis = lista;
        window.renderizarTablaAuditoriaQF();
    } catch (err) {
        contTabla.innerHTML = `<div style="text-align:center; padding:35px; color:var(--accent-red);">❌ Error al leer auditoría: ${err.message}</div>`;
    }
};

window.cerrarModalAuditoriaMultidosisQF = function () {
    const modal = document.getElementById("modal-auditoria-multidosis");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 220);
};

window.obtenerRegistrosAuditoriaFiltradosQF = function () {
    const srv = (document.getElementById("aud-filtro-servicio")?.value || "").toUpperCase();
    const mot = document.getElementById("aud-filtro-motivo")?.value || "";
    const desde = document.getElementById("aud-filtro-desde")?.value || "";
    const hasta = document.getElementById("aud-filtro-hasta")?.value || "";
    const txt = window.quitarTildes((document.getElementById("aud-filtro-texto")?.value || "").trim().toLowerCase());

    return (window.cacheAuditoriaMultidosis || []).filter(r => {
        if (srv && (r.servicioResponsable || "").toUpperCase() !== srv) return false;
        if (mot && r.motivo !== mot) return false;
        if (desde && (r.fechaISO || "") < desde) return false;
        if (hasta && (r.fechaISO || "") > hasta) return false;
        if (txt) {
            const bolsa = window.quitarTildes([
                r.medicamento, r.servicioResponsable, r.motivo, r.solicitadoPor,
                r.explicacion, r.paciente, r.ficha, r.registradoPorNombre
            ].join(" ").toLowerCase());
            if (!bolsa.includes(txt)) return false;
        }
        return true;
    });
};

window.renderizarTablaAuditoriaQF = function () {
    const filtrados = window.obtenerRegistrosAuditoriaFiltradosQF();
    const kpis = document.getElementById("aud-kpis-grid");
    const cont = document.getElementById("aud-contenedor-tabla");

    // Calcular top servicio y top fármaco
    const conteoSrv = {};
    const conteoMed = {};
    filtrados.forEach(r => {
        const s = r.servicioResponsable || "SIN SERVICIO";
        const m = r.medicamento || "SIN FÁRMACO";
        conteoSrv[s] = (conteoSrv[s] || 0) + 1;
        conteoMed[m] = (conteoMed[m] || 0) + 1;
    });

    const topSrv = Object.entries(conteoSrv).sort((a, b) => b[1] - a[1])[0];
    const topMed = Object.entries(conteoMed).sort((a, b) => b[1] - a[1])[0];

    if (kpis) {
        kpis.innerHTML = `
            <div class="aud-kpi-card" style="border-left: 4px solid #ff9800;">
                <small>Total Re-despachos</small>
                <b style="color: #ff9800; font-size: 20px;">${filtrados.length}</b>
            </div>
            <div class="aud-kpi-card" style="border-left: 4px solid var(--accent-red);">
                <small>Servicio con más incidencias</small>
                <b style="color: var(--accent-red); font-size: 13.5px;">${topSrv ? `${topSrv[0]} (${topSrv[1]})` : "—"}</b>
            </div>
            <div class="aud-kpi-card" style="border-left: 4px solid var(--accent-blue);">
                <small>Fármaco más repuesto</small>
                <b style="color: var(--accent-blue); font-size: 13.5px;">${topMed ? `${topMed[0]} (${topMed[1]})` : "—"}</b>
            </div>
        `;
    }

    if (!cont) return;

    if (filtrados.length === 0) {
        cont.innerHTML = `
            <div style="text-align: center; padding: 45px 20px; color: var(--text-muted); font-size: 13px;">
                <span class="material-icons-round" style="font-size: 40px; display: block; margin-bottom: 8px; opacity: 0.4;">verified</span>
                No se registran múltiples despachos con los filtros seleccionados.
            </div>`;
        return;
    }

    cont.innerHTML = `
        <table class="aud-tabla">
            <thead>
                <tr>
                    <th style="width: 105px;">Fecha</th>
                    <th style="width: 115px;">Servicio Resp.</th>
                    <th style="width: 175px;">Fármaco / Saldo Perdido</th>
                    <th style="width: 145px;">Motivo / Solicitante</th>
                    <th>Explicación y Paciente</th>
                    <th style="width: 42px; text-align:center;"></th>
                </tr>
            </thead>
            <tbody>
                ${filtrados.map(r => `
                    <tr>
                        <td style="font-size: 11px; white-space: nowrap;">
                            <b>${(r.fechaHoraDisplay || r.fechaISO || "").split(" ")[0]}</b><br>
                            <span style="opacity: 0.7;">${(r.fechaHoraDisplay || "").split(" ")[1] || ""}</span>
                        </td>
                        <td>
                            <span class="aud-badge-srv">${r.servicioResponsable || "-"}</span>
                        </td>
                        <td>
                            <div style="font-weight: 900; font-size: 12.5px;">${r.medicamento}</div>
                            <div style="font-size: 10.5px; color: var(--accent-red); font-weight: 700; margin-top: 2px;">
                                +${r.unidadesRepuestas} ${r.unidadDespacho || "env."} · Restaban ${r.saldoTeoricoPerdido ?? 0} ${r.unidadSaldo || ""}
                            </div>
                        </td>
                        <td>
                            <div style="font-weight: 800; font-size: 11.5px; color: #ff9800;">${r.motivo}</div>
                            <div style="font-size: 11px; margin-top: 3px;">Solicita: <b>${r.solicitadoPor}</b></div>
                            <div style="font-size: 10px; opacity: 0.7;">Despacha: ${r.registradoPorNombre || "-"}</div>
                        </td>
                        <td>
                            <div style="font-size: 12px; line-height: 1.4;">"${r.explicacion}"</div>
                            <div style="font-size: 10.5px; opacity: 0.75; margin-top: 4px;">
                                Paciente: <b>${r.paciente}</b> · ${r.cama || ""} · Ficha: ${r.ficha || "S/F"}
                            </div>
                        </td>
                        <td style="text-align: center;">
                            <button type="button" onclick="window.eliminarRegistroAuditoriaQF('${r.id}')" title="Eliminar registro" style="background: rgba(255,82,82,0.12); color: var(--accent-red); border: none; border-radius: 6px; width: 28px; height: 28px; cursor: pointer;">
                                <span class="material-icons-round" style="font-size: 16px;">delete_outline</span>
                            </button>
                        </td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
    `;
};

window.eliminarRegistroAuditoriaQF = async function (idDoc) {
    if (typeof window.esUsuarioRolQF !== "function" || !window.esUsuarioRolQF()) return;
    if (!confirm("⚠️ ¿Eliminar este registro de la auditoría de múltiples despachos?")) return;
    try {
        await deleteDoc(doc(window.db, "auditoria_multidosis", idDoc));
        window.cacheAuditoriaMultidosis = window.cacheAuditoriaMultidosis.filter(x => x.id !== idDoc);
        window.renderizarTablaAuditoriaQF();
        window.actualizarBotonAuditoriaMenuInicioQF();
    } catch (e) {
        alert("❌ No se pudo eliminar: " + e.message);
    }
};

window.exportarCSVAuditoriaMultidosisQF = function () {
    const registros = window.obtenerRegistrosAuditoriaFiltradosQF();
    if (registros.length === 0) {
        alert("⚠️ No hay registros para exportar con los filtros actuales.");
        return;
    }

    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const encabezados = [
        "Fecha y Hora", "Servicio Responsable", "Medicamento", "Unidades Repuestas",
        "Saldo Teórico Perdido", "Unidad Saldo", "Motivo", "Solicitado Por (Servicio)",
        "Explicación", "Paciente", "Cama", "N° Ficha", "Registrado Por (Farmacia)"
    ];

    const lineas = [encabezados.map(esc).join(";")];
    registros.forEach(r => {
        lineas.push([
            r.fechaHoraDisplay || r.fechaISO,
            r.servicioResponsable,
            r.medicamento,
            r.unidadesRepuestas,
            r.saldoTeoricoPerdido,
            r.unidadSaldo,
            r.motivo,
            r.solicitadoPor,
            r.explicacion,
            r.paciente,
            r.cama,
            r.ficha,
            r.registradoPorNombre
        ].map(esc).join(";"));
    });

    const blob = new Blob(["\uFEFF" + lineas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Auditoria_Multidosis_${window.obtenerFechaLocalISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
};

window.imprimirInformeAuditoriaMultidosisQF = function () {
    const registros = window.obtenerRegistrosAuditoriaFiltradosQF();
    if (registros.length === 0) {
        alert("⚠️ No hay registros de auditoría para generar el informe con los filtros actuales.");
        return;
    }

    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const fechaGen = new Date().toLocaleDateString("es-CL");
    const horaGen = new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });

    const filtroSrv = document.getElementById("aud-filtro-servicio")?.value || "TODOS LOS SERVICIOS";
    const filtroMot = document.getElementById("aud-filtro-motivo")?.value || "TODOS LOS MOTIVOS";
    const filtroDesde = document.getElementById("aud-filtro-desde")?.value || "Inicio";
    const filtroHasta = document.getElementById("aud-filtro-hasta")?.value || "Hoy";

    // Resúmenes agrupados por Servicio y por Motivo
    const porServicio = {};
    const porMotivo = {};
    registros.forEach(r => {
        const s = r.servicioResponsable || "SIN SERVICIO";
        const m = r.motivo || "SIN MOTIVO";
        porServicio[s] = (porServicio[s] || 0) + 1;
        porMotivo[m] = (porMotivo[m] || 0) + 1;
    });

    const filasResumenSrv = Object.entries(porServicio)
        .sort((a, b) => b[1] - a[1])
        .map(([s, c]) => `<tr><td style="font-weight:700;">${s}</td><td style="text-align:center; font-weight:900;">${c}</td><td style="text-align:center;">${Math.round((c / registros.length) * 100)}%</td></tr>`)
        .join("");

    const filasResumenMot = Object.entries(porMotivo)
        .sort((a, b) => b[1] - a[1])
        .map(([m, c]) => `<tr><td style="font-weight:700;">${m}</td><td style="text-align:center; font-weight:900;">${c}</td><td style="text-align:center;">${Math.round((c / registros.length) * 100)}%</td></tr>`)
        .join("");

    const filasDetalle = registros.map((r, idx) => `
        <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="white-space:nowrap;">${r.fechaHoraDisplay || r.fechaISO}</td>
            <td style="font-weight:800;">${r.servicioResponsable}</td>
            <td><b>${r.medicamento}</b><br><small>+${r.unidadesRepuestas} ${r.unidadDespacho || "env."} (Saldo prev: ${r.saldoTeoricoPerdido ?? 0} ${r.unidadSaldo || ""})</small></td>
            <td><b>${r.motivo}</b></td>
            <td>${r.solicitadoPor}<br><small style="color:#444;">Reg: ${r.registradoPorNombre || "-"}</small></td>
            <td>${r.explicacion}<br><small style="color:#444;">Pac: ${r.paciente} (${r.cama || "-"} · F:${r.ficha || "S/F"})</small></td>
        </tr>
    `).join("");

    const html = `
        <html>
        <head>
            <title>Informe Auditoría Múltiples Despachos - ${fechaGen}</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap');
                body { font-family: 'Inter', sans-serif; color: #000; padding: 18px; margin: 0; background: #fff; }
                .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #000; padding-bottom: 10px; margin-bottom: 14px; }
                .hdr h1 { margin: 0; font-size: 17px; font-weight: 900; text-transform: uppercase; }
                .hdr p { margin: 3px 0 0 0; font-size: 11px; color: #333; font-weight: 600; }
                .meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; background: #f2f2f7; border: 1px solid #000; padding: 8px 12px; border-radius: 6px; font-size: 11px; font-weight: 700; margin-bottom: 14px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .resumen-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
                h2 { font-size: 12px; font-weight: 900; text-transform: uppercase; margin: 0 0 6px 0; }
                table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
                th, td { border: 1px solid #000; padding: 5px 7px; vertical-align: top; }
                th { background: #e5e5ea; font-size: 10px; font-weight: 900; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                tr { page-break-inside: avoid; }
                .firma { margin-top: 34px; display: flex; justify-content: flex-end; }
                .firma-box { width: 260px; text-align: center; }
                .firma-linea { border-bottom: 1.5px solid #000; height: 32px; margin-bottom: 5px; }
                @media print {
                    @page { size: letter landscape; margin: 10mm; }
                    body { padding: 0; }
                }
            </style>
        </head>
        <body>
            <div class="hdr">
                <div>
                    <h1>Informe de Auditoría — Múltiples Despachos (Multidosis)</h1>
                    <p>Unidad de Farmacia Hospitalaria · Hospital El Pino · Emitido el ${fechaGen} a las ${horaGen}</p>
                </div>
                <div style="text-align: right; font-size: 11px;">
                    <b>Químico Farmacéutico:</b> ${usuario.nombre || "QF"}<br>
                    <b>Total Incidencias:</b> ${registros.length}
                </div>
            </div>

            <div class="meta">
                <span>SERVICIO: ${filtroSrv}</span>
                <span>MOTIVO: ${filtroMot}</span>
                <span>PERÍODO: ${filtroDesde} a ${filtroHasta}</span>
            </div>

            <div class="resumen-grid">
                <div>
                    <h2>Resumen por Servicio Responsable</h2>
                    <table>
                        <thead><tr><th style="text-align:left;">Servicio</th><th style="width:65px;">Casos</th><th style="width:55px;">%</th></tr></thead>
                        <tbody>${filasResumenSrv}</tbody>
                    </table>
                </div>
                <div>
                    <h2>Resumen por Motivo Declarado</h2>
                    <table>
                        <thead><tr><th style="text-align:left;">Motivo</th><th style="width:65px;">Casos</th><th style="width:55px;">%</th></tr></thead>
                        <tbody>${filasResumenMot}</tbody>
                    </table>
                </div>
            </div>

            <h2>Detalle Cronológico de Reposiciones</h2>
            <table>
                <thead>
                    <tr>
                        <th style="width:26px;">N°</th>
                        <th style="width:95px;">Fecha / Hora</th>
                        <th style="width:90px;">Servicio Resp.</th>
                        <th style="width:165px;">Medicamento / Saldo Perdido</th>
                        <th style="width:125px;">Motivo</th>
                        <th style="width:130px;">Solicitante (Sala)</th>
                        <th>Explicación y Paciente</th>
                    </tr>
                </thead>
                <tbody>${filasDetalle}</tbody>
            </table>

            <div class="firma">
                <div class="firma-box">
                    <div class="firma-linea"></div>
                    <b style="font-size:11px;">QF ${usuario.nombre || "QUÍMICO FARMACÉUTICO"}</b><br>
                    <span style="font-size:10px; color:#444;">Auditoría Farmacia Hospitalaria · Hospital El Pino</span>
                </div>
            </div>
        </body>
        </html>
    `;

    const win = window.open("", "_blank");
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 300);
};

// Enganchar visibilidad del botón de Auditoría en Menú de Inicio al loguear o volver al menú
if (typeof window.actualizarVisibilidadBotonesInfoQF === "function" && !window._wrapAuditoriaMenuQF) {
    window._wrapAuditoriaMenuQF = true;
    const _origVisAud = window.actualizarVisibilidadBotonesInfoQF;
    window.actualizarVisibilidadBotonesInfoQF = function () {
        _origVisAud();
        window.actualizarBotonAuditoriaMenuInicioQF();
    };
}

if (typeof window.volverAlMenuPrincipal === "function" && !window._wrapVolverAudQF) {
    window._wrapVolverAudQF = true;
    const _origVolverAud = window.volverAlMenuPrincipal;
    window.volverAlMenuPrincipal = function () {
        _origVolverAud();
        window.actualizarBotonAuditoriaMenuInicioQF();
    };
}

setTimeout(() => {
    window.actualizarBotonAuditoriaMenuInicioQF();
}, 800);

// ============================================================================
// 29. AUDITORÍA DE ALERTAS CLÍNICAS CDSS (SOBREDOSIS, INTERACCIONES, ALERGIAS)
// ============================================================================
window._contextoAuditoriaCDSS = null;
window.cacheAuditoriaAlertasCDSS = [];

window._escHtmlAudCDSS = function (str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
};

// Inyectar campo opcional de observación y aviso anti-error de digitación en el modal CDSS
window.prepararPanelConfirmacionAuditoriaCDSS = function (tipoEtiqueta) {
    const panelDoctor = document.querySelector("#modal-overlay .modal-doctor-panel");
    if (!panelDoctor) return;

    // Asegurar que existan los inputs de médico (por si antes se usó Orden de Compra)
    if (!document.getElementById("modal-medNombre")) {
        panelDoctor.innerHTML = `
            <label>Médico que indica / confirma la prescripción *</label>
            <div class="modal-row-inputs">
                <input type="text" id="modal-medNombre" list="medicosList" placeholder="Escriba o seleccione médico..." onchange="window.autoCompletarRut()" autocomplete="off">
                <input type="text" id="modal-medRut" placeholder="RUT del médico">
            </div>
            <datalist id="medicosList"></datalist>`;
    }

    if (typeof window.refrescarDatalistMedicosDOM === "function") {
        window.refrescarDatalistMedicosDOM();
    }
    if (typeof window.configurarAutocompletadoBidireccionalMedico === "function") {
        window.configurarAutocompletadoBidireccionalMedico();
    }

    const textoAvisoAud = `<b>Control de Auditoría QF (${window._escHtmlAudCDSS(tipoEtiqueta)}):</b> Solo se guardará registro al ingresar el médico y presionar <b>DOSIS ACEPTADA</b>. Si fue un error de digitación (ej. un cero de más), presione <b>CERRAR</b> y corrija la celda.`;

    let bloqueExtra = document.getElementById("bloque-extra-auditoria-cdss");
    if (!bloqueExtra) {
        bloqueExtra = document.createElement("div");
        bloqueExtra.id = "bloque-extra-auditoria-cdss";
        bloqueExtra.className = "cdss-aud-extra";
        bloqueExtra.innerHTML = `
            <input type="text" id="modal-aud-obs-cdss" placeholder="Justificación clínica / observación del médico (opcional)..." autocomplete="off" class="cdss-aud-obs-input">
            <div class="cdss-aud-aviso-antitipo">
                <span class="material-icons-round" style="font-size: 16px; flex-shrink: 0;">verified_user</span>
                <span id="modal-aud-aviso-texto">${textoAvisoAud}</span>
            </div>
        `;
        panelDoctor.appendChild(bloqueExtra);
    } else {
        const inpObs = document.getElementById("modal-aud-obs-cdss");
        if (inpObs) inpObs.value = "";
        const spanAviso = document.getElementById("modal-aud-aviso-texto");
        if (spanAviso) spanAviso.innerHTML = textoAvisoAud;
    }
};

// Guardar referencia al handler original de #btn-aceptar-dosis (Sección 9)
window._origClickAceptarDosisCDSS = document.getElementById("btn-aceptar-dosis")?.onclick || null;

window._handlerAceptarConAuditoriaCDSS = function (ev) {
    const tipoActual = window.tipoAlertaActual;
    const esAuditable = ["SOBREDOSIS", "INTERACCION", "ALERGIA"].includes(tipoActual);

    const nombreMed = (document.getElementById("modal-medNombre")?.value || "").trim().toUpperCase();
    const rutMed = (document.getElementById("modal-medRut")?.value || "").trim().toUpperCase();
    const obsClinica = (document.getElementById("modal-aud-obs-cdss")?.value || "").trim();

    // Si es alerta auditable y falta el médico, dejar que el handler base avise y NO registrar en auditoría
    if (esAuditable && !nombreMed) {
        if (typeof window._origClickAceptarDosisCDSS === "function") {
            window._origClickAceptarDosisCDSS.call(this, ev);
        }
        return;
    }

    // Capturar fotografía clínica ANTES de que resetearCerrarModal limpie el modal
    let payloadAuditoria = null;
    if (esAuditable) {
        const ctx = window._contextoAuditoriaCDSS || {};
        const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
        const ahora = new Date();
        const fechaISO = typeof window.obtenerFechaLocalISO === "function"
            ? window.obtenerFechaLocalISO(ahora)
            : ahora.toISOString().split("T")[0];
        const fechaHoraDisplay = `${ahora.toLocaleDateString("es-CL")} ${ahora.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}`;

        let medicamentoTxt = ctx.medicamento || "";
        let viaTxt = "";
        let dosisTxt = "";
        let posoTxt = "";
        let esquemaTxt = "";

        if (tipoActual === "INTERACCION" && window.datosInteraccionActiva) {
            const { m1, m2, alerta } = window.datosInteraccionActiva;
            const f1 = document.querySelector(`#grillaFila tr[data-row="${m1.rowId}"]`);
            const f2 = document.querySelector(`#grillaFila tr[data-row="${m2.rowId}"]`);
            const in1 = f1 ? f1.querySelectorAll("input") : [];
            const in2 = f2 ? f2.querySelectorAll("input") : [];
            medicamentoTxt = `${alerta?.medA || m1.nombreCompleto} + ${alerta?.medB || m2.nombreCompleto}`;
            const esq1 = [in1[0]?.value, in1[2]?.value, in1[3]?.value].filter(Boolean).join(" ");
            const esq2 = [in2[0]?.value, in2[2]?.value, in2[3]?.value].filter(Boolean).join(" ");
            esquemaTxt = [esq1, esq2].filter(Boolean).join("  +  ");
        } else {
            const rowId = ctx.rowId ?? window.filaAlertaActiva;
            const fila = document.querySelector(`#grillaFila tr[data-row="${rowId}"]`);
            if (fila) {
                const inps = fila.querySelectorAll("input");
                medicamentoTxt = (inps[0]?.value || medicamentoTxt).trim();
                viaTxt = (inps[1]?.value || "").trim();
                dosisTxt = (inps[2]?.value || "").trim();
                posoTxt = (inps[3]?.value || "").trim();
                esquemaTxt = [viaTxt, dosisTxt, posoTxt].filter(Boolean).join(" · ");
            }
        }

        const rutPacientePlano = (document.getElementById("rut")?.value || "").trim();
        payloadAuditoria = {
            id: `CDSS_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
            timestamp: Date.now(),
            fechaISO,
            fechaHoraDisplay,
            tipoAlerta: ctx.tipoEtiqueta || (tipoActual === "INTERACCION" ? "INTERACCIÓN" : tipoActual),
            nivelSeveridad: ctx.nivel || (tipoActual === "SOBREDOSIS" ? "ALTA" : "CRÍTICA"),
            servicio: (document.getElementById("servicio")?.value || "SIN SERVICIO").trim().toUpperCase(),
            cama: (document.getElementById("cama")?.value || "").trim(),
            paciente: (document.getElementById("paciente")?.value || "PACIENTE SIN NOMBRE").trim().toUpperCase(),
            ficha: (document.getElementById("ficha")?.value || "").trim(),
            rut_Vault: window.cifrarDatoSensible(rutPacientePlano),
            peso: (document.getElementById("peso")?.value || "").trim(),
            diagnostico: (document.getElementById("diagnostico")?.value || "").trim(),
            medicamento: medicamentoTxt.toUpperCase(),
            via: viaTxt,
            dosis: dosisTxt,
            posologia: posoTxt,
            esquema: esquemaTxt,
            detalleAlerta: ctx.detalleAlerta || "",
            medicoNombre: nombreMed,
            medicoRut: rutMed || "S/R",
            observacion: obsClinica,
            registradoPorNombre: usuario.nombre || "Farmacia",
            registradoPorRol: usuario.rol || "Clínico"
        };
    }

    // Ejecutar la validación normal del perfil
    if (typeof window._origClickAceptarDosisCDSS === "function") {
        window._origClickAceptarDosisCDSS.call(this, ev);
    }

    // Guardar en Firestore solo tras confirmación efectiva con médico
    if (payloadAuditoria) {
        if (typeof window.guardarMedicoNuevoSiNoExiste === "function") {
            window.guardarMedicoNuevoSiNoExiste(nombreMed, rutMed);
        }
        window.registrarAuditoriaAlertaCDSS(payloadAuditoria);
        window._contextoAuditoriaCDSS = null;
    }
};

window.registrarAuditoriaAlertaCDSS = async function (payload) {
    try {
        if (!window.db || !payload || !payload.id) return;
        await setDoc(doc(window.db, "auditoria_alertas_cdss", payload.id), payload);
        window.mostrarToastFarmacia(
            `<b>${payload.tipoAlerta}</b> en <b>${payload.medicamento}</b> (Médico: ${payload.medicoNombre}) registrada en auditoría QF.`,
            "📋 Auditoría Clínica Registrada"
        );
        window.actualizarBotonAuditoriaCDSSMenuInicioQF();
    } catch (err) {
        console.error("Error guardando auditoría de alerta CDSS:", err);
    }
};

// Re-vincular botón aceptar y habilitar clic en la celda ⚠️ para reabrir si se cerró por revisión
window._activarReaperturaCeldaAlerta = function (rowId, fnReabrir) {
    const fila = document.querySelector(`#grillaFila tr[data-row="${rowId}"]`);
    const celda = fila?.querySelectorAll("input")[4];
    if (!celda) return;
    celda.style.cursor = "pointer";
    celda.title = "Clic para confirmar con médico prescriptor y registrar en auditoría";
    celda.onclick = () => {
        if (celda.value && celda.value.includes("⚠️")) {
            fnReabrir();
        }
    };
};

// Enganchar los modales de Sobredosis, Alergia, Interacción y Restringidos (protegiendo el handler tras Albúmina)
const _origMostrarModalAlertaAud = window.mostrarModalAlerta;
window.mostrarModalAlerta = function (medicamento, mensaje) {
    const rowId = window.filaAlertaActiva;
    window._contextoAuditoriaCDSS = {
        tipoEtiqueta: "SOBREDOSIS",
        nivel: "ALTA",
        rowId,
        medicamento,
        detalleAlerta: mensaje
    };
    _origMostrarModalAlertaAud(medicamento, mensaje);
    window.prepararPanelConfirmacionAuditoriaCDSS("SOBREDOSIS");
    const btn = document.getElementById("btn-aceptar-dosis");
    if (btn) btn.onclick = window._handlerAceptarConAuditoriaCDSS;
    window._activarReaperturaCeldaAlerta(rowId, () => {
        window.tipoAlertaActual = "SOBREDOSIS";
        window.filaAlertaActiva = rowId;
        window.mostrarModalAlerta(medicamento, mensaje);
    });
};

const _origMostrarModalAlergiaAud = window.mostrarModalAlergia;
window.mostrarModalAlergia = function (medicamento, alergia, esCruce) {
    const rowId = window.filaAlertaActiva;
    const tipoEtiqueta = esCruce ? "ALERGIA CRUZADA" : "ALERGIA";
    const detalle = esCruce
        ? `Alergia cruzada declarada con familia ${String(alergia || "").toUpperCase()}`
        : `Alergia directa declarada a ${String(alergia || "").toUpperCase()}`;
    window._contextoAuditoriaCDSS = {
        tipoEtiqueta,
        nivel: "CRÍTICA",
        rowId,
        medicamento,
        detalleAlerta: detalle
    };
    _origMostrarModalAlergiaAud(medicamento, alergia, esCruce);
    window.prepararPanelConfirmacionAuditoriaCDSS(tipoEtiqueta);
    const btn = document.getElementById("btn-aceptar-dosis");
    if (btn) btn.onclick = window._handlerAceptarConAuditoriaCDSS;
    window._activarReaperturaCeldaAlerta(rowId, () => {
        window.tipoAlertaActual = "ALERGIA";
        window.filaAlertaActiva = rowId;
        window.datosAlergiaActiva = { medicamento, alergia };
        window.mostrarModalAlergia(medicamento, alergia, esCruce);
    });
};

const _origMostrarModalInteraccionAud = window.mostrarModalInteraccion;
window.mostrarModalInteraccion = function (alerta) {
    const datosInt = window.datosInteraccionActiva;
    window._contextoAuditoriaCDSS = {
        tipoEtiqueta: "INTERACCIÓN",
        nivel: (alerta?.nivel || "CRÍTICA").toUpperCase(),
        medicamento: `${alerta?.medA || ""} + ${alerta?.medB || ""}`,
        detalleAlerta: alerta?.mensaje || ""
    };
    _origMostrarModalInteraccionAud(alerta);
    window.prepararPanelConfirmacionAuditoriaCDSS("INTERACCIÓN");
    const btn = document.getElementById("btn-aceptar-dosis");
    if (btn) btn.onclick = window._handlerAceptarConAuditoriaCDSS;

    if (datosInt?.m1?.rowId) {
        window._activarReaperturaCeldaAlerta(datosInt.m1.rowId, () => {
            window.tipoAlertaActual = "INTERACCION";
            window.datosInteraccionActiva = datosInt;
            window.mostrarModalInteraccion(alerta);
        });
    }
    if (datosInt?.m2?.rowId) {
        window._activarReaperturaCeldaAlerta(datosInt.m2.rowId, () => {
            window.tipoAlertaActual = "INTERACCION";
            window.datosInteraccionActiva = datosInt;
            window.mostrarModalInteraccion(alerta);
        });
    }
};

const _origMostrarModalRestringidoAud = window.mostrarModalRestringido;
window.mostrarModalRestringido = function (firma) {
    window._contextoAuditoriaCDSS = null;
    const btn = document.getElementById("btn-aceptar-dosis");
    if (btn) btn.onclick = window._handlerAceptarConAuditoriaCDSS;
    return _origMostrarModalRestringidoAud(firma);
};

// ----------------------------------------------------------------------------
// B. BOTÓN EN MENÚ DE INICIO Y PANEL DE AUDITORÍA CDSS (EXCLUSIVO QF)
// ----------------------------------------------------------------------------
window.actualizarBotonAuditoriaCDSSMenuInicioQF = async function () {
    const pasoServicio = document.getElementById("loginStepService");
    if (!pasoServicio) return;

    const esQF = typeof window.esUsuarioRolQF === "function" ? window.esUsuarioRolQF() : false;
    let wrapper = document.getElementById("wrapper-btn-auditoria-cdss-qf");

    if (!esQF) {
        if (wrapper) wrapper.style.display = "none";
        return;
    }

    if (!wrapper) {
        wrapper = document.createElement("div");
        wrapper.id = "wrapper-btn-auditoria-cdss-qf";
        wrapper.style.cssText = "margin-top: 10px;";
        wrapper.innerHTML = `
            <button type="button" id="btnAuditoriaAlertasCDSSQF" onclick="window.abrirModalAuditoriaAlertasCDSSQF()"
                style="width: 100%; padding: 11px 14px; border-radius: 10px; border: 1.5px solid var(--accent-red); background: rgba(255, 82, 82, 0.14); color: #ff6e6e; font-weight: 900; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; letter-spacing: 0.4px;">
                <span class="material-icons-round" style="font-size: 18px;">gpp_maybe</span>
                <span>AUDITORÍA ALERTAS CLÍNICAS / SOBREDOSIS (QF)</span>
                <span id="badge-count-auditoria-cdss-qf" style="display: none; background: var(--accent-red); color: #fff; font-size: 10px; font-weight: 900; padding: 2px 7px; border-radius: 12px;">0</span>
            </button>
        `;
        pasoServicio.appendChild(wrapper);
    }

    wrapper.style.display = "block";

    try {
        if (window.db) {
            const snap = await getDocs(collection(window.db, "auditoria_alertas_cdss"));
            const badge = document.getElementById("badge-count-auditoria-cdss-qf");
            if (badge) {
                if (snap.size > 0) {
                    badge.textContent = snap.size;
                    badge.style.display = "inline-block";
                } else {
                    badge.style.display = "none";
                }
            }
        }
    } catch (e) { }
};

window.abrirModalAuditoriaAlertasCDSSQF = async function () {
    if (typeof window.esUsuarioRolQF !== "function" || !window.esUsuarioRolQF()) {
        alert("🔒 ACCESO EXCLUSIVO\n\nLa Auditoría de Alertas Clínicas (Sobredosis, Interacciones y Alergias) es visible únicamente para Químicos Farmacéuticos.");
        return;
    }

    let modal = document.getElementById("modal-auditoria-cdss");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-auditoria-cdss";
        modal.className = "modal-overlay";
        modal.style.cssText = "z-index: 999999999; display: none;";
        modal.innerHTML = `
            <div class="modal-container aud-modal-box" style="width: 1040px; max-width: 96vw; max-height: 92vh; display: flex; flex-direction: column; gap: 12px;">
                <div class="modal-header" style="justify-content: space-between; align-items: center; border-bottom: 1px solid var(--glass-border); padding-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span class="material-icons-round icon" style="color: var(--accent-red); font-size: 38px; background: rgba(255,82,82,0.14); padding: 10px; border-radius: 50%;">gpp_maybe</span>
                        <div>
                            <div class="badge-container" style="margin-bottom: 3px;">
                                <span class="badge" style="background: var(--accent-red); color: #fff;">EXCLUSIVO QUÍMICO FARMACÉUTICO</span>
                                <span class="badge inc-badge-auditoria">SOLO INDICACIONES CONFIRMADAS</span>
                            </div>
                            <div style="font-size: 19px; font-weight: 900; color: var(--text-main); text-transform: uppercase;">
                                AUDITORÍA DE SOBREDOSIS, INTERACCIONES Y ALERGIAS
                            </div>
                            <div style="color: var(--text-muted); font-size: 12px; margin-top: 2px;">
                                Registro clínico de indicaciones confirmadas por médico prescriptor (excluye errores de digitación corregidos).
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="window.cerrarModalAuditoriaAlertasCDSSQF()" style="background: rgba(255,82,82,0.15); color: var(--accent-red); border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>

                <!-- Filtros -->
                <div class="aud-filtros-bar">
                    <select id="cdss-filtro-tipo" class="login-input" style="margin: 0; padding: 7px 10px; font-size: 12px; width: auto;" onchange="window.renderizarTablaAuditoriaCDSSQF()">
                        <option value="">Todos los tipos</option>
                        <option value="SOBREDOSIS">Sobredosis</option>
                        <option value="INTERACCIÓN">Interacción</option>
                        <option value="ALERGIA">Alergia</option>
                        <option value="ALERGIA CRUZADA">Alergia Cruzada</option>
                    </select>
                    <select id="cdss-filtro-servicio" class="login-input" style="margin: 0; padding: 7px 10px; font-size: 12px; width: auto;" onchange="window.renderizarTablaAuditoriaCDSSQF()"></select>
                    <select id="cdss-filtro-medico" class="login-input" style="margin: 0; padding: 7px 10px; font-size: 12px; width: auto; max-width: 210px;" onchange="window.renderizarTablaAuditoriaCDSSQF()"></select>
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="font-size: 10.5px; font-weight: 800; color: var(--text-muted);">DESDE:</span>
                        <input type="date" id="cdss-filtro-desde" class="login-input" style="margin: 0; padding: 6px 8px; font-size: 11.5px; width: auto;" onchange="window.renderizarTablaAuditoriaCDSSQF()">
                    </div>
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="font-size: 10.5px; font-weight: 800; color: var(--text-muted);">HASTA:</span>
                        <input type="date" id="cdss-filtro-hasta" class="login-input" style="margin: 0; padding: 6px 8px; font-size: 11.5px; width: auto;" onchange="window.renderizarTablaAuditoriaCDSSQF()">
                    </div>
                    <input type="text" id="cdss-filtro-texto" class="login-input" placeholder="🔍 Fármaco, médico, paciente, ficha o detalle..." style="margin: 0; padding: 7px 12px; font-size: 12px; flex: 1; min-width: 170px; text-align: left;" oninput="window.renderizarTablaAuditoriaCDSSQF()">
                </div>

                <!-- KPIs dinámicos -->
                <div id="cdss-kpis-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;"></div>

                <!-- Tabla -->
                <div id="cdss-contenedor-tabla" style="flex: 1; overflow-y: auto; max-height: 390px; border: 1px solid var(--glass-border); border-radius: 12px; background: rgba(0,0,0,0.12);"></div>

                <div class="modal-actions" style="margin-top: 4px; justify-content: space-between; gap: 10px;">
                    <button type="button" class="btn-entendido" style="flex: 0.6;" onclick="window.cerrarModalAuditoriaAlertasCDSSQF()">CERRAR</button>
                    <button type="button" class="btn-entendido" style="flex: 1; border-color: var(--accent-green); color: var(--accent-green); display: flex; align-items: center; justify-content: center; gap: 6px;" onclick="window.exportarCSVAuditoriaCDSSQF()">
                        <span class="material-icons-round" style="font-size: 18px;">download</span>
                        EXPORTAR EXCEL (CSV)
                    </button>
                    <button type="button" class="btn-validar" style="flex: 1.4; background: linear-gradient(135deg, #ff5252, #d32f2f); color: #fff; font-weight: 900; display: flex; align-items: center; justify-content: center; gap: 6px;" onclick="window.imprimirInformeAuditoriaCDSSQF()">
                        <span class="material-icons-round" style="font-size: 18px;">print</span>
                        GENERAR INFORME DE AUDITORÍA (PDF)
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    const listaServicios = (window.datosGlobales?.servicios?.length > 0) ? window.datosGlobales.servicios : window.LISTA_SERVICIOS_BASE;
    document.getElementById("cdss-filtro-servicio").innerHTML =
        `<option value="">Todos los servicios</option>` +
        listaServicios.map(s => `<option value="${s.toUpperCase()}">${s.toUpperCase()}</option>`).join("");

    document.getElementById("cdss-filtro-tipo").value = "";
    document.getElementById("cdss-filtro-desde").value = "";
    document.getElementById("cdss-filtro-hasta").value = "";
    document.getElementById("cdss-filtro-texto").value = "";

    const contTabla = document.getElementById("cdss-contenedor-tabla");
    contTabla.innerHTML = `<div style="text-align:center; padding:45px; color:var(--text-muted); font-size:13px;"><span class="material-icons-round" style="font-size:34px; animation:spin 1.5s linear infinite; display:block; margin-bottom:8px;">sync</span>Cargando auditoría de alertas clínicas desde Firestore...</div>`;

    modal.style.display = "flex";
    void modal.offsetHeight;
    modal.classList.add("show");

    try {
        const snap = await getDocs(collection(window.db, "auditoria_alertas_cdss"));
        const lista = [];
        snap.forEach(docSnap => {
            const d = docSnap.data();
            d.id = docSnap.id;
            lista.push(d);
        });
        lista.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        window.cacheAuditoriaAlertasCDSS = lista;

        // Poblar selector dinámico de Médicos presentes en la auditoría
        const medicosUnicos = Array.from(new Set(lista.map(r => (r.medicoNombre || "").trim().toUpperCase()).filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, "es"));
        document.getElementById("cdss-filtro-medico").innerHTML =
            `<option value="">Todos los médicos</option>` +
            medicosUnicos.map(m => `<option value="${window._escHtmlAudCDSS(m)}">${window._escHtmlAudCDSS(m)}</option>`).join("");

        window.renderizarTablaAuditoriaCDSSQF();
    } catch (err) {
        contTabla.innerHTML = `<div style="text-align:center; padding:35px; color:var(--accent-red);">❌ Error al leer auditoría CDSS: ${window._escHtmlAudCDSS(err.message)}</div>`;
    }
};

window.cerrarModalAuditoriaAlertasCDSSQF = function () {
    const modal = document.getElementById("modal-auditoria-cdss");
    if (!modal) return;
    modal.classList.remove("show");
    setTimeout(() => modal.style.display = "none", 220);
};

window.obtenerRegistrosAuditoriaCDSSFiltradosQF = function () {
    const tipo = (document.getElementById("cdss-filtro-tipo")?.value || "").toUpperCase();
    const srv = (document.getElementById("cdss-filtro-servicio")?.value || "").toUpperCase();
    const med = (document.getElementById("cdss-filtro-medico")?.value || "").toUpperCase();
    const desde = document.getElementById("cdss-filtro-desde")?.value || "";
    const hasta = document.getElementById("cdss-filtro-hasta")?.value || "";
    const txt = window.quitarTildes((document.getElementById("cdss-filtro-texto")?.value || "").trim().toLowerCase());

    return (window.cacheAuditoriaAlertasCDSS || []).filter(r => {
        if (tipo && (r.tipoAlerta || "").toUpperCase() !== tipo) return false;
        if (srv && (r.servicio || "").toUpperCase() !== srv) return false;
        if (med && (r.medicoNombre || "").toUpperCase() !== med) return false;
        if (desde && (r.fechaISO || "") < desde) return false;
        if (hasta && (r.fechaISO || "") > hasta) return false;
        if (txt) {
            const bolsa = window.quitarTildes([
                r.tipoAlerta, r.medicamento, r.esquema, r.detalleAlerta,
                r.medicoNombre, r.medicoRut, r.observacion, r.servicio,
                r.paciente, r.ficha, r.registradoPorNombre
            ].join(" ").toLowerCase());
            if (!bolsa.includes(txt)) return false;
        }
        return true;
    });
};

window.renderizarTablaAuditoriaCDSSQF = function () {
    const filtrados = window.obtenerRegistrosAuditoriaCDSSFiltradosQF();
    const kpis = document.getElementById("cdss-kpis-grid");
    const cont = document.getElementById("cdss-contenedor-tabla");
    const esc = window._escHtmlAudCDSS;

    const conteoMedico = {};
    const conteoSrv = {};
    const conteoMed = {};
    let nSob = 0, nInt = 0, nAle = 0;

    filtrados.forEach(r => {
        const t = (r.tipoAlerta || "").toUpperCase();
        if (t.includes("SOBREDOSIS")) nSob++;
        else if (t.includes("INTERACC")) nInt++;
        else if (t.includes("ALERGIA")) nAle++;

        const docName = r.medicoNombre || "NO ESPECIFICADO";
        const s = r.servicio || "SIN SERVICIO";
        const f = r.medicamento || "SIN FÁRMACO";
        conteoMedico[docName] = (conteoMedico[docName] || 0) + 1;
        conteoSrv[s] = (conteoSrv[s] || 0) + 1;
        conteoMed[f] = (conteoMed[f] || 0) + 1;
    });

    const topMedico = Object.entries(conteoMedico).sort((a, b) => b[1] - a[1])[0];
    const topSrv = Object.entries(conteoSrv).sort((a, b) => b[1] - a[1])[0];
    const topMed = Object.entries(conteoMed).sort((a, b) => b[1] - a[1])[0];

    if (kpis) {
        kpis.innerHTML = `
            <div class="aud-kpi-card" style="border-left: 4px solid var(--accent-red);">
                <small>Alertas Confirmadas</small>
                <b style="color: var(--accent-red); font-size: 19px;">${filtrados.length}</b>
                <span style="font-size: 10px; color: var(--text-muted); font-weight: 700;">Sob: ${nSob} · Int: ${nInt} · Ale: ${nAle}</span>
            </div>
            <div class="aud-kpi-card" style="border-left: 4px solid #ff9800;">
                <small>Médico con más alertas</small>
                <b style="color: #ff9800; font-size: 12.5px;">${topMedico ? `${esc(topMedico[0])} (${topMedico[1]})` : "—"}</b>
            </div>
            <div class="aud-kpi-card" style="border-left: 4px solid var(--accent-blue);">
                <small>Servicio con más alertas</small>
                <b style="color: var(--accent-blue); font-size: 12.5px;">${topSrv ? `${esc(topSrv[0])} (${topSrv[1]})` : "—"}</b>
            </div>
            <div class="aud-kpi-card" style="border-left: 4px solid #b388ff;">
                <small>Fármaco más frecuente</small>
                <b style="color: #b388ff; font-size: 12.5px;">${topMed ? `${esc(topMed[0])} (${topMed[1]})` : "—"}</b>
            </div>
        `;
    }

    if (!cont) return;

    if (filtrados.length === 0) {
        cont.innerHTML = `
            <div style="text-align: center; padding: 45px 20px; color: var(--text-muted); font-size: 13px;">
                <span class="material-icons-round" style="font-size: 40px; display: block; margin-bottom: 8px; opacity: 0.4;">verified_user</span>
                No se registran alertas clínicas confirmadas con los filtros seleccionados.
            </div>`;
        return;
    }

    const claseTipoBadge = (tipo) => {
        const t = (tipo || "").toUpperCase();
        if (t.includes("INTERACC")) return "cdss-badge-interaccion";
        if (t.includes("ALERGIA")) return "cdss-badge-alergia";
        return "cdss-badge-sobredosis";
    };

    cont.innerHTML = `
        <table class="aud-tabla">
            <thead>
                <tr>
                    <th style="width: 96px;">Fecha</th>
                    <th style="width: 115px;">Tipo / Servicio</th>
                    <th style="width: 170px;">Médico Prescriptor</th>
                    <th style="width: 195px;">Fármaco y Esquema</th>
                    <th>Detalle Clínico y Paciente</th>
                    <th style="width: 42px; text-align:center;"></th>
                </tr>
            </thead>
            <tbody>
                ${filtrados.map(r => `
                    <tr>
                        <td style="font-size: 11px; white-space: nowrap;">
                            <b>${esc((r.fechaHoraDisplay || r.fechaISO || "").split(" ")[0])}</b><br>
                            <span style="opacity: 0.7;">${esc((r.fechaHoraDisplay || "").split(" ")[1] || "")}</span>
                        </td>
                        <td>
                            <span class="cdss-badge-tipo ${claseTipoBadge(r.tipoAlerta)}">${esc(r.tipoAlerta)}</span>
                            <div style="margin-top: 5px;"><span class="aud-badge-srv">${esc(r.servicio || "-")}</span></div>
                        </td>
                        <td>
                            <div style="font-weight: 900; font-size: 12px;">${esc(r.medicoNombre || "-")}</div>
                            <div style="font-size: 10.5px; opacity: 0.75; margin-top: 2px;">RUT: ${esc(r.medicoRut || "S/R")}</div>
                            <div style="font-size: 10px; opacity: 0.65; margin-top: 2px;">Valida: ${esc(r.registradoPorNombre || "-")}</div>
                        </td>
                        <td>
                            <div style="font-weight: 900; font-size: 12px;">${esc(r.medicamento)}</div>
                            <div style="font-size: 11px; color: var(--accent-blue); font-weight: 700; margin-top: 2px;">${esc(r.esquema || "-")}</div>
                        </td>
                        <td>
                            <div style="font-size: 11.5px; line-height: 1.4;">${esc(r.detalleAlerta || "Alerta clínica confirmada")}</div>
                            ${r.observacion ? `<div style="font-size: 11px; color: #ff9800; font-weight: 700; margin-top: 3px;">Obs: "${esc(r.observacion)}"</div>` : ""}
                            <div style="font-size: 10.5px; opacity: 0.75; margin-top: 4px;">
                                Paciente: <b>${esc(r.paciente)}</b> · ${esc(r.cama || "-")} · Ficha: ${esc(r.ficha || "S/F")}${r.peso ? ` · ${esc(r.peso)} kg` : ""}
                            </div>
                        </td>
                        <td style="text-align: center;">
                            <button type="button" onclick="window.eliminarRegistroAuditoriaCDSSQF('${esc(r.id)}')" title="Eliminar registro" style="background: rgba(255,82,82,0.12); color: var(--accent-red); border: none; border-radius: 6px; width: 28px; height: 28px; cursor: pointer;">
                                <span class="material-icons-round" style="font-size: 16px;">delete_outline</span>
                            </button>
                        </td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
    `;
};

window.eliminarRegistroAuditoriaCDSSQF = async function (idDoc) {
    if (typeof window.esUsuarioRolQF !== "function" || !window.esUsuarioRolQF()) return;
    if (!confirm("⚠️ ¿Eliminar este registro de la auditoría de alertas clínicas?")) return;
    try {
        await deleteDoc(doc(window.db, "auditoria_alertas_cdss", idDoc));
        window.cacheAuditoriaAlertasCDSS = window.cacheAuditoriaAlertasCDSS.filter(x => x.id !== idDoc);
        window.renderizarTablaAuditoriaCDSSQF();
        window.actualizarBotonAuditoriaCDSSMenuInicioQF();
    } catch (e) {
        alert("❌ No se pudo eliminar: " + e.message);
    }
};

window.exportarCSVAuditoriaCDSSQF = function () {
    const registros = window.obtenerRegistrosAuditoriaCDSSFiltradosQF();
    if (registros.length === 0) {
        alert("⚠️ No hay registros para exportar con los filtros actuales.");
        return;
    }

    const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const encabezados = [
        "Fecha y Hora", "Tipo Alerta", "Servicio", "Cama", "Médico Prescriptor", "RUT Médico",
        "Medicamento(s)", "Esquema Indicado", "Detalle Alerta Clínica", "Observación Confirmación",
        "Paciente", "N° Ficha", "Peso (kg)", "Diagnóstico", "Validado Por (Farmacia)"
    ];

    const lineas = [encabezados.map(escCsv).join(";")];
    registros.forEach(r => {
        lineas.push([
            r.fechaHoraDisplay || r.fechaISO,
            r.tipoAlerta,
            r.servicio,
            r.cama,
            r.medicoNombre,
            r.medicoRut,
            r.medicamento,
            r.esquema,
            r.detalleAlerta,
            r.observacion,
            r.paciente,
            r.ficha,
            r.peso,
            r.diagnostico,
            r.registradoPorNombre
        ].map(escCsv).join(";"));
    });

    const blob = new Blob(["\uFEFF" + lineas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const hoy = typeof window.obtenerFechaLocalISO === "function" ? window.obtenerFechaLocalISO() : new Date().toISOString().split("T")[0];
    a.download = `Auditoria_Alertas_CDSS_${hoy}.csv`;
    a.click();
    URL.revokeObjectURL(url);
};

window.imprimirInformeAuditoriaCDSSQF = function () {
    const registros = window.obtenerRegistrosAuditoriaCDSSFiltradosQF();
    if (registros.length === 0) {
        alert("⚠️ No hay registros de alertas clínicas para generar el informe con los filtros actuales.");
        return;
    }

    const esc = window._escHtmlAudCDSS;
    const usuario = JSON.parse(sessionStorage.getItem("FarmaPerfil_Sesion") || "{}");
    const fechaGen = new Date().toLocaleDateString("es-CL");
    const horaGen = new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });

    const filtroTipo = document.getElementById("cdss-filtro-tipo")?.value || "TODOS LOS TIPOS";
    const filtroSrv = document.getElementById("cdss-filtro-servicio")?.value || "TODOS LOS SERVICIOS";
    const filtroMed = document.getElementById("cdss-filtro-medico")?.value || "TODOS LOS MÉDICOS";
    const filtroDesde = document.getElementById("cdss-filtro-desde")?.value || "Inicio";
    const filtroHasta = document.getElementById("cdss-filtro-hasta")?.value || "Hoy";

    const porMedico = {};
    const porTipo = {};
    const porServicio = {};
    registros.forEach(r => {
        const m = r.medicoNombre || "NO ESPECIFICADO";
        const t = r.tipoAlerta || "ALERTA";
        const s = r.servicio || "SIN SERVICIO";
        porMedico[m] = (porMedico[m] || 0) + 1;
        porTipo[t] = (porTipo[t] || 0) + 1;
        porServicio[s] = (porServicio[s] || 0) + 1;
    });

    const armarTablaResumen = (mapa) => Object.entries(mapa)
        .sort((a, b) => b[1] - a[1])
        .map(([k, c]) => `<tr><td style="font-weight:700;">${esc(k)}</td><td style="text-align:center; font-weight:900;">${c}</td><td style="text-align:center;">${Math.round((c / registros.length) * 100)}%</td></tr>`)
        .join("");

    const filasDetalle = registros.map((r, idx) => `
        <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="white-space:nowrap;">${esc(r.fechaHoraDisplay || r.fechaISO)}</td>
            <td style="font-weight:900;">${esc(r.tipoAlerta)}<br><small style="font-weight:700; color:#333;">${esc(r.servicio)} (${esc(r.cama || "-")})</small></td>
            <td><b>${esc(r.medicoNombre)}</b><br><small style="color:#444;">RUT: ${esc(r.medicoRut || "S/R")}</small></td>
            <td><b>${esc(r.medicamento)}</b><br><small>${esc(r.esquema || "-")}</small></td>
            <td>
                ${esc(r.detalleAlerta)}
                ${r.observacion ? `<br><b>Obs:</b> ${esc(r.observacion)}` : ""}
                <br><small style="color:#444;">Pac: ${esc(r.paciente)} · Ficha: ${esc(r.ficha || "S/F")}${r.peso ? ` · ${esc(r.peso)} kg` : ""} · Reg: ${esc(r.registradoPorNombre || "-")}</small>
            </td>
        </tr>
    `).join("");

    const html = `
        <html>
        <head>
            <title>Informe Auditoría Alertas Clínicas CDSS - ${fechaGen}</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap');
                body { font-family: 'Inter', sans-serif; color: #000; padding: 18px; margin: 0; background: #fff; }
                .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #000; padding-bottom: 10px; margin-bottom: 14px; }
                .hdr h1 { margin: 0; font-size: 16.5px; font-weight: 900; text-transform: uppercase; }
                .hdr p { margin: 3px 0 0 0; font-size: 11px; color: #333; font-weight: 600; }
                .meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; background: #f2f2f7; border: 1px solid #000; padding: 8px 12px; border-radius: 6px; font-size: 10.5px; font-weight: 700; margin-bottom: 14px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .resumen-grid { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 12px; margin-bottom: 16px; }
                h2 { font-size: 11.5px; font-weight: 900; text-transform: uppercase; margin: 0 0 6px 0; }
                table { width: 100%; border-collapse: collapse; font-size: 10px; }
                th, td { border: 1px solid #000; padding: 5px 6px; vertical-align: top; }
                th { background: #e5e5ea; font-size: 9.5px; font-weight: 900; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                tr { page-break-inside: avoid; }
                .firma { margin-top: 32px; display: flex; justify-content: flex-end; }
                .firma-box { width: 260px; text-align: center; }
                .firma-linea { border-bottom: 1.5px solid #000; height: 32px; margin-bottom: 5px; }
                @media print {
                    @page { size: letter landscape; margin: 10mm; }
                    body { padding: 0; }
                }
            </style>
        </head>
        <body>
            <div class="hdr">
                <div>
                    <h1>Informe de Auditoría Clínica — Sobredosis, Interacciones y Alergias Confirmadas</h1>
                    <p>Unidad de Farmacia Hospitalaria · Hospital El Pino · Emitido el ${fechaGen} a las ${horaGen}</p>
                </div>
                <div style="text-align: right; font-size: 11px;">
                    <b>Químico Farmacéutico:</b> ${esc(usuario.nombre || "QF")}<br>
                    <b>Total Alertas Confirmadas:</b> ${registros.length}
                </div>
            </div>

            <div class="meta">
                <span>TIPO: ${esc(filtroTipo)}</span>
                <span>SERVICIO: ${esc(filtroSrv)}</span>
                <span>MÉDICO: ${esc(filtroMed)}</span>
                <span>PERÍODO: ${esc(filtroDesde)} a ${esc(filtroHasta)}</span>
            </div>

            <div class="resumen-grid">
                <div>
                    <h2>Resumen por Médico Prescriptor</h2>
                    <table>
                        <thead><tr><th style="text-align:left;">Médico</th><th style="width:50px;">Casos</th><th style="width:45px;">%</th></tr></thead>
                        <tbody>${armarTablaResumen(porMedico)}</tbody>
                    </table>
                </div>
                <div>
                    <h2>Resumen por Tipo de Alerta</h2>
                    <table>
                        <thead><tr><th style="text-align:left;">Tipo</th><th style="width:50px;">Casos</th><th style="width:45px;">%</th></tr></thead>
                        <tbody>${armarTablaResumen(porTipo)}</tbody>
                    </table>
                </div>
                <div>
                    <h2>Resumen por Servicio Clínico</h2>
                    <table>
                        <thead><tr><th style="text-align:left;">Servicio</th><th style="width:50px;">Casos</th><th style="width:45px;">%</th></tr></thead>
                        <tbody>${armarTablaResumen(porServicio)}</tbody>
                    </table>
                </div>
            </div>

            <h2>Detalle Cronológico de Indicaciones Confirmadas</h2>
            <table>
                <thead>
                    <tr>
                        <th style="width:24px;">N°</th>
                        <th style="width:92px;">Fecha / Hora</th>
                        <th style="width:110px;">Alerta / Servicio</th>
                        <th style="width:140px;">Médico Prescriptor</th>
                        <th style="width:170px;">Fármaco y Esquema</th>
                        <th>Detalle Clínico, Observación y Paciente</th>
                    </tr>
                </thead>
                <tbody>${filasDetalle}</tbody>
            </table>

            <div class="firma">
                <div class="firma-box">
                    <div class="firma-linea"></div>
                    <b style="font-size:11px;">QF ${esc(usuario.nombre || "QUÍMICO FARMACÉUTICO")}</b><br>
                    <span style="font-size:10px; color:#444;">Auditoría Farmacia Hospitalaria · Hospital El Pino</span>
                </div>
            </div>
        </body>
        </html>
    `;

    const win = window.open("", "_blank");
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 300);
};

// Enganchar visibilidad del botón en Menú de Inicio al loguear o volver al menú
if (typeof window.actualizarVisibilidadBotonesInfoQF === "function" && !window._wrapAuditoriaCDSSMenuQF) {
    window._wrapAuditoriaCDSSMenuQF = true;
    const _origVisAudCDSS = window.actualizarVisibilidadBotonesInfoQF;
    window.actualizarVisibilidadBotonesInfoQF = function () {
        _origVisAudCDSS();
        window.actualizarBotonAuditoriaCDSSMenuInicioQF();
    };
}

if (typeof window.volverAlMenuPrincipal === "function" && !window._wrapVolverAudCDSSQF) {
    window._wrapVolverAudCDSSQF = true;
    const _origVolverAudCDSS = window.volverAlMenuPrincipal;
    window.volverAlMenuPrincipal = function () {
        _origVolverAudCDSS();
        window.actualizarBotonAuditoriaCDSSMenuInicioQF();
    };
}

// ============================================================================
// 30. REORDENAMIENTO DE MEDICAMENTOS POR ARRASTRE (DRAG & DROP + ALT+FLECHAS)
// ============================================================================
window._filaArrastradaGrilla = null;

window.actualizarVisibilidadHandlesArrastre = function () {
    const esSoloLectura = window.isModoHistorico === true;
    document.querySelectorAll("#grillaFila tr").forEach(fila => {
        const handle = fila.querySelector(".btn-drag-fila");
        const inpMed = fila.querySelector('input[data-lista="nombres"]');
        if (!handle || !inpMed) return;

        const tieneMed = inpMed.value.trim() !== "";
        handle.classList.toggle("activo", tieneMed && !esSoloLectura);
    });
};

window.limpiarIndicadoresDropGrilla = function () {
    document.querySelectorAll("#grillaFila tr.fila-drop-arriba, #grillaFila tr.fila-drop-abajo").forEach(tr => {
        tr.classList.remove("fila-drop-arriba", "fila-drop-abajo");
    });
};

window.reordenarFilaGrilla = function (filaOrigen, filaDestino, insertarDespues = false) {
    if (!filaOrigen || !filaDestino || filaOrigen === filaDestino || window.isModoHistorico) return;
    const tbody = document.getElementById("grillaFila");
    if (!tbody) return;

    const filasAntes = Array.from(tbody.querySelectorAll("tr"));
    const idxAntes = filasAntes.indexOf(filaOrigen);

    // 1. Mover la fila completa en el DOM (incluye fármaco, posología, todos los días, checks y clases)
    if (insertarDespues) {
        tbody.insertBefore(filaOrigen, filaDestino.nextSibling);
    } else {
        tbody.insertBefore(filaOrigen, filaDestino);
    }

    const filasDespues = Array.from(tbody.querySelectorAll("tr"));
    const idxDespues = filasDespues.indexOf(filaOrigen);
    if (idxAntes === idxDespues) return;

    // 2. Construir mapa de reindexación (oldRowId -> newRowId) y actualizar data-row
    const mapaRowId = {};
    filasDespues.forEach((tr, nuevoIdx) => {
        const viejoId = String(tr.dataset.row ?? nuevoIdx);
        const nuevoId = String(nuevoIdx);
        mapaRowId[viejoId] = nuevoId;
        tr.dataset.row = nuevoId;
    });

    // 3. Reasignar claves en medicamentosPendientes (Restringidos, Albúmina y Controlados CTRL|)
    if (window.medicamentosPendientes && typeof window.medicamentosPendientes === "object") {
        const nuevoPend = {};
        Object.entries(window.medicamentosPendientes).forEach(([clave, val]) => {
            if (!val || typeof val !== "object") {
                nuevoPend[clave] = val;
                return;
            }
            const copia = { ...val };
            if (clave.startsWith("CTRL|")) {
                const partes = clave.split("|");
                const viejoR = partes[1];
                const nuevoR = mapaRowId[viejoR] ?? viejoR;
                partes[1] = nuevoR;
                copia.rowId = nuevoR;
                nuevoPend[partes.join("|")] = copia;
            } else if (clave.includes("|")) {
                const sep = clave.indexOf("|");
                const viejoR = clave.slice(0, sep);
                const resto = clave.slice(sep + 1);
                const nuevoR = mapaRowId[viejoR] ?? viejoR;
                copia.rowId = nuevoR;
                nuevoPend[`${nuevoR}|${resto}`] = copia;
            } else {
                nuevoPend[clave] = copia;
            }
        });
        window.medicamentosPendientes = nuevoPend;

        const idCamaFallback = ((document.getElementById("servicio")?.value || "sin") + "_" + (document.getElementById("cama")?.value || "sincama")).toLowerCase().replace(/\s+/g, "_");
        const llaveMaestra = typeof window.obtenerLlaveMaestraPaciente === "function" ? window.obtenerLlaveMaestraPaciente() : idCamaFallback;
        const rutAct = document.getElementById("rut")?.value.trim() || idCamaFallback;
        localStorage.setItem("pendientes_" + llaveMaestra, JSON.stringify(window.medicamentosPendientes));
        localStorage.setItem("pendientes_" + rutAct, JSON.stringify(window.medicamentosPendientes));
        localStorage.setItem("pendientes_" + idCamaFallback, JSON.stringify(window.medicamentosPendientes));
    }

    // 4. Reasignar autorizacionesPorFila (Albúmina)
    if (window.autorizacionesPorFila && typeof window.autorizacionesPorFila === "object") {
        const nuevoAut = {};
        Object.entries(window.autorizacionesPorFila).forEach(([viejoR, val]) => {
            const nuevoR = mapaRowId[String(viejoR)] ?? String(viejoR);
            nuevoAut[nuevoR] = (val && typeof val === "object") ? { ...val, rowId: nuevoR } : val;
        });
        window.autorizacionesPorFila = nuevoAut;
    }

    // 5. Reasignar sobredosisValidadas y alertasEmitidas
    const remapearSetPorPrefijo = (setOrig) => {
        if (!(setOrig instanceof Set)) return;
        const nuevos = [];
        setOrig.forEach(firma => {
            const sep = String(firma).indexOf("|");
            if (sep > 0) {
                const pref = String(firma).slice(0, sep);
                if (Object.prototype.hasOwnProperty.call(mapaRowId, pref)) {
                    nuevos.push(mapaRowId[pref] + String(firma).slice(sep));
                    return;
                }
            }
            nuevos.push(firma);
        });
        setOrig.clear();
        nuevos.forEach(f => setOrig.add(f));
    };
    remapearSetPorPrefijo(window.sobredosisValidadas);
    remapearSetPorPrefijo(window.alertasEmitidas);

    // 6. Sincronizar posibles solicitudes QF pendientes en Firestore si cambió su rowId
    const srvActual = (document.getElementById("servicio")?.value || "").trim().toLowerCase();
    const camaActual = (document.getElementById("cama")?.value || "").trim().toLowerCase();
    if (srvActual && camaActual && Array.isArray(window.solicitudesVisacionCache)) {
        const idCamaDoc = `${srvActual}_${camaActual}`.replace(/\s+/g, "_");
        window.solicitudesVisacionCache
            .filter(s => s.idCamaDoc === idCamaDoc && s.estado === "PENDIENTE")
            .forEach(sol => {
                const viejoR = String(sol.rowId);
                const nuevoR = mapaRowId[viejoR];
                if (nuevoR && nuevoR !== viejoR) {
                    const nuevaFirma = sol.firmaOriginal && sol.firmaOriginal.includes("|")
                        ? `${nuevoR}|${sol.firmaOriginal.slice(sol.firmaOriginal.indexOf("|") + 1)}`
                        : `${nuevoR}|${(sol.medicamento || "").toLowerCase()}`;
                    updateDoc(doc(window.db, "solicitudes_qf", sol.idSolicitud), {
                        rowId: nuevoR,
                        firmaOriginal: nuevaFirma
                    }).catch(() => { });
                }
            });
    }

    // 7. Refrescar motores visuales (Multidosis, Controlados, Albúmina) y guardar en la nube
    if (typeof window.actualizarSaldosYSidebar === "function") window.actualizarSaldosYSidebar();
    if (typeof window.aplicarControladosEnGrilla === "function") window.aplicarControladosEnGrilla();
    if (typeof window.renderizarSidebarControlados === "function") window.renderizarSidebarControlados();
    if (typeof window.aplicarProtocoloAlbuminaEnGrilla === "function") window.aplicarProtocoloAlbuminaEnGrilla(null);
    if (typeof window.actualizarSidebarPendientes === "function") window.actualizarSidebarPendientes();
    window.actualizarVisibilidadHandlesArrastre();

    // Efecto visual breve de confirmación en la fila movida
    filaOrigen.classList.remove("fila-recien-movida");
    void filaOrigen.offsetWidth;
    filaOrigen.classList.add("fila-recien-movida");
    setTimeout(() => filaOrigen.classList.remove("fila-recien-movida"), 900);

    if (typeof window.programarAutoguardado === "function") {
        window.programarAutoguardado();
    }
};

window.inicializarArrastreFilasGrilla = function () {
    const tbody = document.getElementById("grillaFila");
    if (!tbody) return;

    tbody.querySelectorAll("tr").forEach(fila => {
        const tdFarmaco = fila.children[0];
        if (!tdFarmaco || tdFarmaco.querySelector(".btn-drag-fila")) return;

        const handle = document.createElement("span");
        handle.className = "btn-drag-fila";
        handle.title = "Arrastra para cambiar de orden (o usa Alt/Option + ↑ / ↓)";
        handle.innerHTML = `<span class="material-icons-round" style="font-size: 16px;">drag_indicator</span>`;

        // Activar draggable solo al sujetar el tirador para no interferir con la selección de texto en los inputs
        handle.addEventListener("mousedown", () => {
            if (window.isModoHistorico) return;
            const inpMed = fila.querySelector('input[data-lista="nombres"]');
            if (!inpMed || !inpMed.value.trim()) return;
            fila.setAttribute("draggable", "true");
        });

        handle.addEventListener("mouseup", () => {
            fila.setAttribute("draggable", "false");
        });

        tdFarmaco.insertBefore(handle, tdFarmaco.firstChild);
    });

    if (window._listenersArrastreGrillaActivos) {
        window.actualizarVisibilidadHandlesArrastre();
        return;
    }
    window._listenersArrastreGrillaActivos = true;

    tbody.addEventListener("dragstart", function (e) {
        const fila = e.target.closest("tr");
        if (!fila || fila.getAttribute("draggable") !== "true" || window.isModoHistorico) {
            e.preventDefault();
            return;
        }

        if (document.activeElement && document.activeElement.tagName === "INPUT") {
            document.activeElement.blur();
        }
        const menuFlotante = document.getElementById("menu-flotante");
        if (menuFlotante) menuFlotante.style.display = "none";

        window._filaArrastradaGrilla = fila;
        fila.classList.add("fila-arrastrando");

        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = "move";
            try { e.dataTransfer.setData("text/plain", fila.dataset.row || ""); } catch (err) { }
        }
    });

    tbody.addEventListener("dragover", function (e) {
        if (!window._filaArrastradaGrilla) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";

        // Auto-scroll suave si se arrastra cerca del borde superior o inferior de la grilla
        const wrapper = document.getElementById("contenedor-scroll-grilla");
        if (wrapper) {
            const wRect = wrapper.getBoundingClientRect();
            if (e.clientY < wRect.top + 48) wrapper.scrollTop -= 12;
            else if (e.clientY > wRect.bottom - 48) wrapper.scrollTop += 12;
        }

        const filaObj = e.target.closest("tr");
        window.limpiarIndicadoresDropGrilla();
        if (!filaObj || filaObj === window._filaArrastradaGrilla) return;

        const rect = filaObj.getBoundingClientRect();
        const mitad = rect.top + rect.height / 2;
        if (e.clientY > mitad) {
            filaObj.classList.add("fila-drop-abajo");
        } else {
            filaObj.classList.add("fila-drop-arriba");
        }
    });

    tbody.addEventListener("drop", function (e) {
        if (!window._filaArrastradaGrilla) return;
        e.preventDefault();

        const filaOrigen = window._filaArrastradaGrilla;
        const filaObj = e.target.closest("tr");
        const insertarDespues = filaObj ? filaObj.classList.contains("fila-drop-abajo") : false;

        window.limpiarIndicadoresDropGrilla();
        if (filaObj && filaObj !== filaOrigen) {
            window.reordenarFilaGrilla(filaOrigen, filaObj, insertarDespues);
        }
    });

    tbody.addEventListener("dragend", function () {
        if (window._filaArrastradaGrilla) {
            window._filaArrastradaGrilla.classList.remove("fila-arrastrando");
            window._filaArrastradaGrilla.setAttribute("draggable", "false");
        }
        window._filaArrastradaGrilla = null;
        window.limpiarIndicadoresDropGrilla();
    });

    // Atajo de teclado: Alt/Option + ↑ o ↓ para subir/bajar la fila actual un puesto
    tbody.addEventListener("keydown", function (e) {
        if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
        if (window.isModoHistorico) return;

        const filaActual = e.target.closest("tr");
        if (!filaActual) return;
        const inpMed = filaActual.querySelector('input[data-lista="nombres"]');
        if (!inpMed || !inpMed.value.trim()) return;

        e.preventDefault();
        e.stopPropagation();

        const inputFoco = e.target;
        if (e.key === "ArrowUp" && filaActual.previousElementSibling) {
            window.reordenarFilaGrilla(filaActual, filaActual.previousElementSibling, false);
            setTimeout(() => inputFoco.focus(), 20);
        } else if (e.key === "ArrowDown" && filaActual.nextElementSibling) {
            window.reordenarFilaGrilla(filaActual, filaActual.nextElementSibling, true);
            setTimeout(() => inputFoco.focus(), 20);
        }
    });

    // Refrescar visibilidad del tirador cuando se escriben o borran fármacos
    tbody.addEventListener("input", (e) => {
        if (e.target.getAttribute?.("data-lista") === "nombres") {
            window.actualizarVisibilidadHandlesArrastre();
        }
    });
    tbody.addEventListener("change", () => window.actualizarVisibilidadHandlesArrastre());

    window.actualizarVisibilidadHandlesArrastre();
};

// Enganches automáticos al cargar cama, limpiar o conciliar días
if (typeof window.cargarTratamientoPacienteCama === "function" && !window._wrapDragCarga) {
    window._wrapDragCarga = true;
    const _origCargarDrag = window.cargarTratamientoPacienteCama;
    window.cargarTratamientoPacienteCama = async function () {
        await _origCargarDrag();
        window.actualizarVisibilidadHandlesArrastre();
    };
}

if (typeof window.limpiarFormularioPerfil === "function" && !window._wrapDragLimpiar) {
    window._wrapDragLimpiar = true;
    const _origLimpiarDrag = window.limpiarFormularioPerfil;
    window.limpiarFormularioPerfil = function () {
        _origLimpiarDrag();
        window.actualizarVisibilidadHandlesArrastre();
    };
}

if (typeof window.confirmarConciliacionDia === "function" && !window._wrapDragConcil) {
    window._wrapDragConcil = true;
    const _origConcilDrag = window.confirmarConciliacionDia;
    window.confirmarConciliacionDia = function () {
        _origConcilDrag();
        window.actualizarVisibilidadHandlesArrastre();
    };
}

setTimeout(() => {
    window.inicializarArrastreFilasGrilla();
}, 400);
setTimeout(() => {
    window.actualizarBotonAuditoriaCDSSMenuInicioQF();
}, 900);

// ============================================================================
// 31. GESTOR INTEGRADO DE MATRIZ DE INTERACCIONES CDSS (PESTAÑA EN GESTOR ARSENAL)
// ============================================================================
window.interaccionEnEdicionFirma = null;

window._escHtmlIntCDSS = function (str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
};

window.generarFirmaParInteraccion = function (medA, medB) {
    const a = window.quitarTildes((medA || "").trim().toUpperCase()).replace(/\s+/g, " ");
    const b = window.quitarTildes((medB || "").trim().toUpperCase()).replace(/\s+/g, " ");
    return [a, b].sort().join("|");
};

// Mejorar el escáner de interacciones para que sea tolerante a tildes (ej: VALPROICO / ÁCIDO VALPROICO)
window.escanearInteraccionesGlobales = function () {
    if (!window.datosGlobales || !Array.isArray(window.datosGlobales.matrizInteracciones)) return;
    const filas = document.querySelectorAll("#grillaFila tr");
    const medsEnGrilla = [];

    filas.forEach(fila => {
        const inputNombre = fila.querySelector('input[data-lista="nombres"]');
        const nombreMed = (inputNombre?.value || "").trim().toUpperCase();
        if (nombreMed) {
            medsEnGrilla.push({
                nombreCompleto: nombreMed,
                nombreNorm: window.quitarTildes(nombreMed),
                rowId: fila.dataset.row,
                celdaAlerta: fila.querySelectorAll("input")[4]
            });
        }
    });

    if (medsEnGrilla.length < 2) return;
    const matriz = window.datosGlobales.matrizInteracciones;
    let modalAbierto = false;

    for (let i = 0; i < medsEnGrilla.length; i++) {
        for (let j = i + 1; j < medsEnGrilla.length; j++) {
            const m1 = medsEnGrilla[i];
            const m2 = medsEnGrilla[j];
            const firmaCruce = [m1.nombreCompleto, m2.nombreCompleto].sort().join("|");
            if (window.interaccionesValidadas.has(firmaCruce)) continue;

            const alerta = matriz.find(int => {
                const a = window.quitarTildes((int.medA || "").trim().toUpperCase());
                const b = window.quitarTildes((int.medB || "").trim().toUpperCase());
                if (!a || !b) return false;
                return (m1.nombreNorm.includes(a) && m2.nombreNorm.includes(b)) ||
                       (m1.nombreNorm.includes(b) && m2.nombreNorm.includes(a));
            });

            if (alerta) {
                m1.celdaAlerta.classList.add("alerta-interaccion");
                if (!m1.celdaAlerta.value.includes("CRUCE")) m1.celdaAlerta.value = "⚠️ CRUCE";
                if (m1.celdaAlerta.nextElementSibling) {
                    m1.celdaAlerta.nextElementSibling.innerHTML = `<b>CRUCE:</b> ${alerta.medA} + ${alerta.medB}`;
                    m1.celdaAlerta.nextElementSibling.style.background = "#ff9800";
                }

                m2.celdaAlerta.classList.add("alerta-interaccion");
                if (!m2.celdaAlerta.value.includes("CRUCE")) m2.celdaAlerta.value = "⚠️ CRUCE";
                if (m2.celdaAlerta.nextElementSibling) {
                    m2.celdaAlerta.nextElementSibling.innerHTML = `<b>CRUCE:</b> ${alerta.medA} + ${alerta.medB}`;
                    m2.celdaAlerta.nextElementSibling.style.background = "#ff9800";
                }

                if (!window.isCargandoPerfil && !modalAbierto && !window.alertasEmitidas.has(firmaCruce) && !document.getElementById("modal-overlay").classList.contains("show")) {
                    window.alertasEmitidas.add(firmaCruce);
                    window.tipoAlertaActual = "INTERACCION";
                    window.datosInteraccionActiva = { m1, m2, alerta };
                    window.mostrarModalInteraccion(alerta);
                    modalAbierto = true;
                }
            }
        }
    }
};

window.poblarDatalistPrincipiosActivos = function () {
    const dl = document.getElementById("int-lista-principios");
    if (!dl) return;

    const fuentes = [
        ...(window.datosGlobales?.nombres || []),
        ...((window.datosGlobales?.catalogo || []).map(f => f.medicamento || ""))
    ];

    const setPrincipios = new Set();
    fuentes.forEach(nombre => {
        const limpio = String(nombre || "").trim();
        if (!limpio) return;
        // Extrae el principio activo base antes de la primera concentración numérica
        const base = limpio.replace(/\s+\d.*$/, "").replace(/[\(\/\-]+$/, "").trim();
        if (base.length >= 3) {
            setPrincipios.add(base.toUpperCase());
        }
    });

    const ordenados = Array.from(setPrincipios).sort((a, b) => a.localeCompare(b, "es"));
    dl.innerHTML = ordenados.map(p => `<option value="${window._escHtmlIntCDSS(p)}">`).join("");
};

window.inyectarPestanaInteraccionesEnGestor = function () {
    const modal = document.getElementById("modal-catalogo-medicamentos");
    if (!modal || document.getElementById("cat-tabs-bar")) return;

    const container = modal.querySelector(".modal-container");
    const header = container?.querySelector(".modal-header");
    const actions = container?.querySelector(".modal-actions");
    if (!container || !header || !actions) return;

    // Actualizar título del encabezado del modal para reflejar ambas funciones
    const tituloDiv = header.querySelector("div > div > div:first-child");
    const subtituloDiv = header.querySelector("div > div > div:nth-child(2)");
    if (tituloDiv) tituloDiv.textContent = "GESTOR DE ARSENAL E INTERACCIONES CDSS";
    if (subtituloDiv) subtituloDiv.innerHTML = "Administra <b>catalogo_cdss</b>, <b>listas_desplegables</b> y <b>matriz_interacciones</b> en Firebase.";

    // Envolver contenido actual de medicamentos dentro de #cat-panel-medicamentos
    const panelMeds = document.createElement("div");
    panelMeds.id = "cat-panel-medicamentos";
    panelMeds.style.cssText = "display: flex; flex-direction: column; flex: 1; min-height: 0;";

    let nodo = header.nextElementSibling;
    while (nodo && nodo !== actions) {
        const siguiente = nodo.nextElementSibling;
        panelMeds.appendChild(nodo);
        nodo = siguiente;
    }

    // Barra de pestañas
    const tabsBar = document.createElement("div");
    tabsBar.id = "cat-tabs-bar";
    tabsBar.className = "cat-tabs-bar";
    tabsBar.innerHTML = `
        <button type="button" id="cat-tab-btn-meds" class="cat-tab-btn active" onclick="window.cambiarTabGestorArsenal('meds')">
            <span class="material-icons-round" style="font-size: 17px;">medication</span>
            <span>ARSENAL DE MEDICAMENTOS</span>
        </button>
        <button type="button" id="cat-tab-btn-int" class="cat-tab-btn" onclick="window.cambiarTabGestorArsenal('int')">
            <span class="material-icons-round" style="font-size: 17px;">compare_arrows</span>
            <span>MATRIZ DE INTERACCIONES</span>
            <span id="cat-badge-interacciones" class="cat-tab-badge">0</span>
        </button>
    `;

    // Panel de Interacciones CDSS
    const panelInt = document.createElement("div");
    panelInt.id = "cat-panel-interacciones";
    panelInt.style.cssText = "display: none; flex-direction: column; flex: 1; min-height: 0;";
    panelInt.innerHTML = `
        <div class="cat-form-box" style="background: rgba(0,0,0,0.18); border: 1px solid var(--glass-border); border-radius: 12px; padding: 14px; margin-top: 10px; display: flex; flex-direction: column; gap: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span id="int-titulo-modo" style="font-size: 11px; font-weight: 900; color: #ff9800; text-transform: uppercase; letter-spacing: 0.5px;">
                    ➕ NUEVA INTERACCIÓN FARMACOLÓGICA
                </span>
                <button type="button" id="int-btn-cancelar-edicion" onclick="window.limpiarFormularioInteraccion()" style="display: none; background: rgba(255,152,0,0.15); color: #ff9800; border: 1px solid #ff9800; border-radius: 6px; padding: 3px 8px; font-size: 10.5px; font-weight: 800; cursor: pointer;">
                    Cancelar edición
                </button>
            </div>

            <div style="display: grid; grid-template-columns: 1.2fr 1.2fr 0.85fr; gap: 10px;">
                <div>
                    <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                        Fármaco A (Principio Activo) *
                    </label>
                    <input type="text" id="int-med-a" list="int-lista-principios" class="login-input" placeholder="Ej: VALPROICO" autocomplete="off" style="margin: 0; padding: 8px 10px; font-size: 13px; text-align: left; text-transform: uppercase;" oninput="window.verificarDuplicadoInteraccionEnVivo()">
                </div>
                <div>
                    <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                        Fármaco B (Principio Activo) *
                    </label>
                    <input type="text" id="int-med-b" list="int-lista-principios" class="login-input" placeholder="Ej: MEROPENEM" autocomplete="off" style="margin: 0; padding: 8px 10px; font-size: 13px; text-align: left; text-transform: uppercase;" oninput="window.verificarDuplicadoInteraccionEnVivo()">
                </div>
                <div>
                    <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: #ff9800; text-transform: uppercase; display: block; margin-bottom: 4px;">
                        Severidad *
                    </label>
                    <select id="int-nivel" class="login-input" style="margin: 0; padding: 8px 10px; font-size: 12.5px; font-weight: 800; cursor: pointer;">
                        <option value="CRÍTICA">CRÍTICA</option>
                        <option value="ALTA">ALTA</option>
                        <option value="MODERADA">MODERADA</option>
                    </select>
                </div>
            </div>
            <datalist id="int-lista-principios"></datalist>

            <div style="font-size: 10.5px; color: var(--text-muted); margin-top: -4px;">
                💡 Usa el principio activo sin dosis (ej. <b>VALPROICO</b> + <b>MEROPENEM</b>) para detectar todas las presentaciones (comprimidos, jarabes, frascos).
            </div>

            <div id="int-aviso-duplicado" style="display: none; font-size: 11.5px; font-weight: 800; color: #ff9800; background: rgba(255,152,0,0.12); border: 1px solid rgba(255,152,0,0.4); padding: 6px 10px; border-radius: 8px;"></div>

            <div>
                <label class="cat-lbl" style="font-size: 10.5px; font-weight: 800; color: var(--accent-blue); text-transform: uppercase; display: block; margin-bottom: 4px;">
                    Consecuencia Clínica y Conducta Recomendada *
                </label>
                <textarea id="int-mensaje" class="login-input" rows="2" placeholder="Ej: Meropenem reduce drásticamente (60-100%) los niveles plasmáticos de ácido valproico en 24-48 h, con alto riesgo de crisis convulsivas..." style="margin: 0; padding: 8px 10px; font-size: 12.5px; text-align: left; resize: vertical; font-family: inherit;"></textarea>
            </div>

            <button type="button" id="int-btn-guardar" onclick="window.guardarInteraccionEnMatriz()" style="width: 100%; padding: 10px; border-radius: 10px; border: none; background: linear-gradient(135deg, #ff9800, #f57c00); color: #000; font-weight: 900; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                <span class="material-icons-round" style="font-size: 18px;">cloud_upload</span>
                GUARDAR INTERACCIÓN EN FIREBASE
            </button>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 10px;">
            <input type="text" id="int-buscar-existente" class="login-input" placeholder="🔍 Buscar interacciones por fármaco, nivel o mensaje..." oninput="window.renderizarListaInteraccionesModal()" style="margin: 0; padding: 7px 12px; font-size: 12.5px; text-align: left; flex: 1;">
            <span id="int-contador-total" style="font-size: 11px; font-weight: 800; color: var(--text-muted); white-space: nowrap;"></span>
        </div>

        <div id="int-lista-existentes" style="flex: 1; overflow-y: auto; max-height: 225px; margin-top: 8px; display: flex; flex-direction: column; gap: 6px; padding-right: 4px;"></div>
    `;

    container.insertBefore(tabsBar, actions);
    container.insertBefore(panelMeds, actions);
    container.insertBefore(panelInt, actions);
};

window.cambiarTabGestorArsenal = function (tab) {
    const panelMeds = document.getElementById("cat-panel-medicamentos");
    const panelInt = document.getElementById("cat-panel-interacciones");
    const btnMeds = document.getElementById("cat-tab-btn-meds");
    const btnInt = document.getElementById("cat-tab-btn-int");
    if (!panelMeds || !panelInt) return;

    const esInt = tab === "int";
    panelMeds.style.display = esInt ? "none" : "flex";
    panelInt.style.display = esInt ? "flex" : "none";
    if (btnMeds) btnMeds.classList.toggle("active", !esInt);
    if (btnInt) btnInt.classList.toggle("active", esInt);

    if (esInt) {
        window.poblarDatalistPrincipiosActivos();
        window.renderizarListaInteraccionesModal();
        setTimeout(() => document.getElementById("int-med-a")?.focus(), 40);
    } else {
        setTimeout(() => document.getElementById("cat-med-nombre")?.focus(), 40);
    }
};

window.limpiarFormularioInteraccion = function () {
    window.interaccionEnEdicionFirma = null;
    const inpA = document.getElementById("int-med-a");
    const inpB = document.getElementById("int-med-b");
    const selNiv = document.getElementById("int-nivel");
    const inpMsg = document.getElementById("int-mensaje");

    if (inpA) inpA.value = "";
    if (inpB) inpB.value = "";
    if (selNiv) selNiv.value = "CRÍTICA";
    if (inpMsg) inpMsg.value = "";

    const titulo = document.getElementById("int-titulo-modo");
    const btnCancel = document.getElementById("int-btn-cancelar-edicion");
    const btnGuardar = document.getElementById("int-btn-guardar");
    const avisoDup = document.getElementById("int-aviso-duplicado");

    if (titulo) {
        titulo.textContent = "➕ NUEVA INTERACCIÓN FARMACOLÓGICA";
        titulo.style.color = "#ff9800";
    }
    if (btnCancel) btnCancel.style.display = "none";
    if (btnGuardar) btnGuardar.innerHTML = `<span class="material-icons-round" style="font-size: 18px;">cloud_upload</span> GUARDAR INTERACCIÓN EN FIREBASE`;
    if (avisoDup) avisoDup.style.display = "none";
};

window.verificarDuplicadoInteraccionEnVivo = function () {
    const a = (document.getElementById("int-med-a")?.value || "").trim();
    const b = (document.getElementById("int-med-b")?.value || "").trim();
    const aviso = document.getElementById("int-aviso-duplicado");
    if (!aviso) return;

    if (!a || !b) {
        aviso.style.display = "none";
        return;
    }

    const aNorm = window.quitarTildes(a.toUpperCase());
    const bNorm = window.quitarTildes(b.toUpperCase());
    if (aNorm === bNorm) {
        aviso.style.display = "block";
        aviso.innerHTML = `⚠️ Fármaco A y Fármaco B deben ser medicamentos distintos.`;
        return;
    }

    const firmaNueva = window.generarFirmaParInteraccion(a, b);
    const existente = (window.datosGlobales?.matrizInteracciones || []).find(item => {
        const f = window.generarFirmaParInteraccion(item.medA, item.medB);
        return f === firmaNueva && f !== window.interaccionEnEdicionFirma;
    });

    if (existente) {
        aviso.style.display = "block";
        aviso.innerHTML = `⚠️ Ya existe esta interacción registrada: <b>${window._escHtmlIntCDSS(existente.medA)} + ${window._escHtmlIntCDSS(existente.medB)}</b> (${window._escHtmlIntCDSS(existente.nivel || "CRÍTICA")}). Búscala abajo si deseas editarla.`;
    } else {
        aviso.style.display = "none";
    }
};

window.cargarInteraccionParaEditar = function (firmaCodificada) {
    const firmaBuscada = decodeURIComponent(firmaCodificada || "");
    const item = (window.datosGlobales?.matrizInteracciones || []).find(
        x => window.generarFirmaParInteraccion(x.medA, x.medB) === firmaBuscada
    );
    if (!item) return;

    window.interaccionEnEdicionFirma = firmaBuscada;
    document.getElementById("int-med-a").value = item.medA || "";
    document.getElementById("int-med-b").value = item.medB || "";
    document.getElementById("int-nivel").value = (item.nivel || "CRÍTICA").toUpperCase();
    document.getElementById("int-mensaje").value = item.mensaje || "";

    const titulo = document.getElementById("int-titulo-modo");
    const btnCancel = document.getElementById("int-btn-cancelar-edicion");
    const btnGuardar = document.getElementById("int-btn-guardar");

    if (titulo) {
        titulo.textContent = `✏️ EDITANDO: ${String(item.medA || "").toUpperCase()} + ${String(item.medB || "").toUpperCase()}`;
        titulo.style.color = "var(--accent-blue)";
    }
    if (btnCancel) btnCancel.style.display = "inline-block";
    if (btnGuardar) btnGuardar.innerHTML = `<span class="material-icons-round" style="font-size: 18px;">save</span> ACTUALIZAR INTERACCIÓN EN FIREBASE`;
    document.getElementById("int-aviso-duplicado").style.display = "none";
    document.getElementById("int-med-a").focus();
};

window.renderizarListaInteraccionesModal = function () {
    const cont = document.getElementById("int-lista-existentes");
    const contador = document.getElementById("int-contador-total");
    const badgeTab = document.getElementById("cat-badge-interacciones");
    const matriz = Array.isArray(window.datosGlobales?.matrizInteracciones) ? window.datosGlobales.matrizInteracciones : [];

    if (badgeTab) badgeTab.textContent = matriz.length;
    if (!cont) return;

    const filtro = window.quitarTildes((document.getElementById("int-buscar-existente")?.value || "").trim().toLowerCase());
    const filtradas = matriz.filter(item => {
        if (!filtro) return true;
        const bolsa = window.quitarTildes(`${item.medA || ""} ${item.medB || ""} ${item.nivel || ""} ${item.mensaje || ""}`.toLowerCase());
        return bolsa.includes(filtro);
    });

    if (contador) contador.textContent = `${filtradas.length} de ${matriz.length} interacciones`;

    if (filtradas.length === 0) {
        cont.innerHTML = `<div style="text-align:center; padding:18px; color:var(--text-muted); font-size:12px;">No se encontraron interacciones registradas con ese criterio.</div>`;
        return;
    }

    const esc = window._escHtmlIntCDSS;
    cont.innerHTML = filtradas.map(item => {
        const firma = window.generarFirmaParInteraccion(item.medA, item.medB);
        const encFirma = encodeURIComponent(firma);
        const niv = (item.nivel || "CRÍTICA").toUpperCase();
        const colorNiv = niv.includes("CRÍT") || niv.includes("CRIT")
            ? "background: rgba(255,82,82,0.18); color: #ff6e6e; border: 1px solid rgba(255,82,82,0.4);"
            : (niv.includes("ALTA")
                ? "background: rgba(255,152,0,0.18); color: #ffab00; border: 1px solid rgba(255,152,0,0.4);"
                : "background: rgba(64,196,255,0.16); color: var(--accent-blue); border: 1px solid rgba(64,196,255,0.4);");

        return `
            <div class="cat-item-fila" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; background: rgba(255,255,255,0.04); border: 1px solid var(--glass-border); padding: 9px 12px; border-radius: 8px; font-size: 12px;">
                <div style="flex: 1; min-width: 0;">
                    <div style="font-weight: 900; color: var(--text-main); display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <span>${esc(item.medA)} <span style="color: #ff9800;">+</span> ${esc(item.medB)}</span>
                        <span style="font-size: 9.5px; font-weight: 900; padding: 1px 6px; border-radius: 4px; ${colorNiv}">${esc(niv)}</span>
                    </div>
                    <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px; line-height: 1.35;">
                        ${esc(item.mensaje || "Sin descripción clínica")}
                    </div>
                </div>
                <div style="display: flex; gap: 6px; flex-shrink: 0;">
                    <button type="button" onclick="window.cargarInteraccionParaEditar('${encFirma}')" style="background: rgba(64,196,255,0.15); color: var(--accent-blue); border: 1px solid rgba(64,196,255,0.35); border-radius: 6px; padding: 4px 9px; font-size: 10.5px; font-weight: 800; cursor: pointer;">
                        EDITAR
                    </button>
                    <button type="button" onclick="window.eliminarInteraccionDeMatriz('${encFirma}')" style="background: rgba(255,82,82,0.14); color: var(--accent-red); border: 1px solid rgba(255,82,82,0.35); border-radius: 6px; padding: 4px 8px; font-size: 10.5px; font-weight: 800; cursor: pointer;">
                        BORRAR
                    </button>
                </div>
            </div>
        `;
    }).join("");
};

window.guardarInteraccionEnMatriz = async function () {
    if (typeof window.tienePermisoGestionCatalogo === "function" && !window.tienePermisoGestionCatalogo()) return;

    const medA = (document.getElementById("int-med-a")?.value || "").replace(/\s+/g, " ").trim().toUpperCase();
    const medB = (document.getElementById("int-med-b")?.value || "").replace(/\s+/g, " ").trim().toUpperCase();
    const nivel = (document.getElementById("int-nivel")?.value || "CRÍTICA").trim().toUpperCase();
    const mensaje = (document.getElementById("int-mensaje")?.value || "").replace(/\s+/g, " ").trim();

    if (!medA || !medB) {
        alert("⚠️ Ingrese ambos fármacos (Fármaco A y Fármaco B).");
        return;
    }
    if (window.quitarTildes(medA) === window.quitarTildes(medB)) {
        alert("⚠️ Fármaco A y Fármaco B deben ser medicamentos distintos.");
        return;
    }
    if (mensaje.length < 5) {
        alert("⚠️ Ingrese la consecuencia clínica o conducta recomendada para esta interacción.");
        document.getElementById("int-mensaje")?.focus();
        return;
    }

    const btn = document.getElementById("int-btn-guardar");
    const htmlPrev = btn ? btn.innerHTML : "";
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="material-icons-round" style="font-size: 18px; animation: spin 1.2s linear infinite;">sync</span> GUARDANDO EN FIRESTORE...`;
    }

    try {
        const refMatriz = doc(window.db, "config_maestra", "matriz_interacciones");
        const snap = await getDoc(refMatriz);
        let interacciones = snap.exists() && Array.isArray(snap.data().interacciones) ? [...snap.data().interacciones] : [];

        const firmaNueva = window.generarFirmaParInteraccion(medA, medB);
        const firmaEditando = window.interaccionEnEdicionFirma;

        const yaExiste = interacciones.some(item => {
            const f = window.generarFirmaParInteraccion(item.medA, item.medB);
            return f === firmaNueva && f !== firmaEditando;
        });

        if (yaExiste) {
            alert("⚠️ Este par de interacción ya existe en la matriz. Búscalo en la lista inferior para editarlo.");
            return;
        }

        const registro = { medA, medB, nivel, mensaje };

        if (firmaEditando) {
            const idx = interacciones.findIndex(item => window.generarFirmaParInteraccion(item.medA, item.medB) === firmaEditando);
            if (idx >= 0) interacciones[idx] = registro;
            else interacciones.push(registro);
        } else {
            interacciones.push(registro);
        }

        interacciones.sort((x, y) => `${x.medA} ${x.medB}`.localeCompare(`${y.medA} ${y.medB}`, "es"));

        await setDoc(refMatriz, { interacciones }, { merge: true });
        window.datosGlobales.matrizInteracciones = interacciones;

        const accionTxt = firmaEditando ? "actualizada" : "agregada";
        window.mostrarToastFarmacia(
            `Interacción <b>${medA} + ${medB}</b> (${nivel}) ${accionTxt} y activa al instante en el CDSS.`,
            "⚡ Matriz de Interacciones Actualizada"
        );

        window.limpiarFormularioInteraccion();
        window.renderizarListaInteraccionesModal();

        // Re-escanear la grilla activa por si el paciente actual ya tiene esta combinación
        if (typeof window.escanearInteraccionesGlobales === "function") {
            window.escanearInteraccionesGlobales();
        }
    } catch (err) {
        console.error("Error guardando interacción:", err);
        alert("❌ Error al guardar interacción en Firestore: " + err.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = htmlPrev || `<span class="material-icons-round" style="font-size: 18px;">cloud_upload</span> GUARDAR INTERACCIÓN EN FIREBASE`;
        }
    }
};

window.eliminarInteraccionDeMatriz = async function (firmaCodificada) {
    if (typeof window.tienePermisoGestionCatalogo === "function" && !window.tienePermisoGestionCatalogo()) return;
    const firmaBorrar = decodeURIComponent(firmaCodificada || "");
    const itemActual = (window.datosGlobales?.matrizInteracciones || []).find(
        x => window.generarFirmaParInteraccion(x.medA, x.medB) === firmaBorrar
    );
    const etiqueta = itemActual ? `${itemActual.medA} + ${itemActual.medB}` : "esta interacción";

    if (!confirm(`⚠️ ¿Eliminar la interacción "${etiqueta}" de la matriz CDSS de todos los usuarios?`)) return;

    try {
        const refMatriz = doc(window.db, "config_maestra", "matriz_interacciones");
        const snap = await getDoc(refMatriz);
        const interacciones = (snap.exists() && Array.isArray(snap.data().interacciones) ? snap.data().interacciones : [])
            .filter(item => window.generarFirmaParInteraccion(item.medA, item.medB) !== firmaBorrar);

        await setDoc(refMatriz, { interacciones }, { merge: true });
        window.datosGlobales.matrizInteracciones = interacciones;

        if (window.interaccionEnEdicionFirma === firmaBorrar) {
            window.limpiarFormularioInteraccion();
        }
        window.renderizarListaInteraccionesModal();
        window.mostrarToastFarmacia(`Se eliminó <b>${etiqueta}</b> de la matriz de interacciones.`, "🗑️ Interacción Eliminada");
    } catch (err) {
        alert("❌ Error al eliminar interacción: " + err.message);
    }
};

// Enganchar la apertura del Gestor de Arsenal para inyectar y sincronizar las pestañas automáticamente
if (typeof window.abrirModalGestionCatalogoMeds === "function" && !window._wrapGestorInteracciones) {
    window._wrapGestorInteracciones = true;
    const _origAbrirGestorCat = window.abrirModalGestionCatalogoMeds;
    window.abrirModalGestionCatalogoMeds = function () {
        _origAbrirGestorCat();
        window.inyectarPestanaInteraccionesEnGestor();
        window.limpiarFormularioInteraccion();
        window.renderizarListaInteraccionesModal();
        window.cambiarTabGestorArsenal("meds");
    };
}

// Actualizar tooltip del botón verde en cabecera cuando se monte
setTimeout(() => {
    const btnCat = document.getElementById("btnCatalogoMedsHeader");
    if (btnCat) btnCat.title = "Gestor de Arsenal e Interacciones CDSS (QF / Admin)";
}, 1200);
