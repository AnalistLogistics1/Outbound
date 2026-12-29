// js/discrepancia-labeling.js
document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.requireAuth === "function") window.requireAuth();

  // =========================================================================
  // 0. ESTADO GLOBAL Y REFERENCIAS DEL DOM
  // =========================================================================
  let listaPriorizados = [];
  let setMedicosSinRS = new Set();
  let listaMedicosSinRsRows = [];
  let hojaRegistros = [];
  let hojaDB = [];
  let fotosHojaActual = [];
  let pestanaActiva = "Registros";

  // Contexto de captura / edición de flecha roja
  let targetSkuContext = null; // { hojaNombre, itemNro, sku }
  let fotoEditandoContext = null; // { id, hoja_nombre, item_nro, sku, foto_url }
  let flechasDibujadas = []; // [{ x1, y1, x2, y2 }]
  let trazoActual = null;
  let dibujandoFlecha = false;

const btnAbrirCapturaFotos = document.getElementById("btnAbrirCapturaFotos");
  const btnConsolidadoFinal = document.getElementById("btnConsolidadoFinal");
  const btnConsolidarDatos = document.getElementById("btnConsolidarDatos");
  const inputExcelOrigen = document.getElementById("inputExcelOrigen");
  const btnGenerarNroReporte = document.getElementById("btnGenerarNroReporte");
  const btnGenerarPlantillas = document.getElementById("btnGenerarPlantillas");
  const btnExportarExcelHoja = document.getElementById("btnExportarExcelHoja");
  const btnExportarPdfHorizontal = document.getElementById("btnExportarPdfHorizontal");
  const btnResetearProceso = document.getElementById("btnResetearProceso");
  const chkMostrarHojasOcultas = document.getElementById("chkMostrarHojasOcultas");
  const estadoProceso = document.getElementById("m3mEstadoProceso");
  const tbodyRegistros = document.getElementById("tbodyRegistros");
  const dynamicTabsContainer = document.getElementById("m3mDynamicTabs");

  const inputCamaraSku = document.getElementById("inputCamaraSku");
  const inputGaleriaSku = document.getElementById("inputGaleriaSku");
  const modalCapturaSku = document.getElementById("modalCapturaSku");
  const modalEditorFlecha = document.getElementById("modalEditorFlecha");
  const canvasEditor = document.getElementById("canvasEditorFlecha");
  const ctxEditor = canvasEditor.getContext("2d");

  // Ventana emergente de estado (Cargando / Completado / Error / Confirmación con Logo)
  const modalEstadoProceso = document.getElementById("modalEstadoProceso");
  const statusCardBox = document.getElementById("statusCardBox");
  const statusSpinner = document.getElementById("statusSpinner");
  const statusCheckIcon = document.getElementById("statusCheckIcon");
  const statusTitulo = document.getElementById("statusTitulo");
  const statusMensaje = document.getElementById("statusMensaje");
  const btnCerrarEstadoProceso = document.getElementById("btnCerrarEstadoProceso");
  const btnCancelarConfirmacion = document.getElementById("btnCancelarConfirmacion");
  const btnConfirmarAccion = document.getElementById("btnConfirmarAccion");
  let resolverConfirmacionActual = null;

  function ocultarBotonesEstado() {
    if (btnCerrarEstadoProceso) btnCerrarEstadoProceso.style.display = "none";
    if (btnCancelarConfirmacion) btnCancelarConfirmacion.style.display = "none";
    if (btnConfirmarAccion) btnConfirmarAccion.style.display = "none";
  }

  function mostrarCargando(
    titulo = "Cargando...",
    mensaje = "Procesando información, por favor espere."
  ) {
    if (!modalEstadoProceso) return;
    resolverConfirmacionActual = null;
    ocultarBotonesEstado();
    statusCardBox.className = "m3m-status-card";
    statusSpinner.style.display = "block";
    statusCheckIcon.style.display = "none";
    statusTitulo.textContent = titulo;
    statusMensaje.textContent = mensaje;
    modalEstadoProceso.style.display = "flex";
  }

  function mostrarCompletado(
    titulo = "Completado",
    mensaje = "El proceso se completó correctamente."
  ) {
    if (!modalEstadoProceso) return;
    resolverConfirmacionActual = null;
    ocultarBotonesEstado();
    statusCardBox.className = "m3m-status-card is-done";
    statusSpinner.style.display = "none";
    statusCheckIcon.style.display = "flex";
    statusCheckIcon.textContent = "✓";
    statusCheckIcon.style.background = "#dcfce7";
    statusCheckIcon.style.color = "#15803d";
    if (btnCerrarEstadoProceso) btnCerrarEstadoProceso.style.display = "inline-block";
    statusTitulo.textContent = titulo;
    statusMensaje.textContent = mensaje;
    modalEstadoProceso.style.display = "flex";
  }

  function mostrarErrorEstado(
    titulo = "Atención",
    mensaje = "Ocurrió un inconveniente durante el proceso."
  ) {
    if (!modalEstadoProceso) return;
    resolverConfirmacionActual = null;
    ocultarBotonesEstado();
    statusCardBox.className = "m3m-status-card is-error";
    statusSpinner.style.display = "none";
    statusCheckIcon.style.display = "flex";
    statusCheckIcon.textContent = "!";
    statusCheckIcon.style.background = "#fee2e2";
    statusCheckIcon.style.color = "#b91c1c";
    if (btnCerrarEstadoProceso) btnCerrarEstadoProceso.style.display = "inline-block";
    statusTitulo.textContent = titulo;
    statusMensaje.textContent = mensaje;
    modalEstadoProceso.style.display = "flex";
  }

  function mostrarConfirmacionConLogo(
    titulo = "Confirmar acción",
    mensaje = "¿Desea continuar?",
    textoConfirmar = "Confirmar"
  ) {
    return new Promise((resolve) => {
      if (!modalEstadoProceso || !btnConfirmarAccion || !btnCancelarConfirmacion) {
        resolve(false);
        return;
      }
      resolverConfirmacionActual = resolve;
      ocultarBotonesEstado();
      statusCardBox.className = "m3m-status-card is-error";
      statusSpinner.style.display = "none";
      statusCheckIcon.style.display = "flex";
      statusCheckIcon.textContent = "?";
      statusCheckIcon.style.background = "#fef3c7";
      statusCheckIcon.style.color = "#b45309";
      statusTitulo.textContent = titulo;
      statusMensaje.textContent = mensaje;
      btnConfirmarAccion.textContent = textoConfirmar;
      btnCancelarConfirmacion.style.display = "inline-block";
      btnConfirmarAccion.style.display = "inline-block";
      modalEstadoProceso.style.display = "flex";
    });
  }

  if (btnCerrarEstadoProceso) {
    btnCerrarEstadoProceso.addEventListener("click", () => {
      modalEstadoProceso.style.display = "none";
    });
  }

  if (btnCancelarConfirmacion) {
    btnCancelarConfirmacion.addEventListener("click", () => {
      modalEstadoProceso.style.display = "none";
      if (resolverConfirmacionActual) {
        const fn = resolverConfirmacionActual;
        resolverConfirmacionActual = null;
        fn(false);
      }
    });
  }

  if (btnConfirmarAccion) {
    btnConfirmarAccion.addEventListener("click", () => {
      modalEstadoProceso.style.display = "none";
      if (resolverConfirmacionActual) {
        const fn = resolverConfirmacionActual;
        resolverConfirmacionActual = null;
        fn(true);
      }
    });
  }

  function fechaHoyDDMMYYYY() {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1
    ).padStart(2, "0")}/${d.getFullYear()}`;
  }

  function normalizarFechaExcel(val, separador = "/") {
    const str = String(val || "").trim();
    if (!str || str === "-") return str;
    let m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      return `${m[1].padStart(2, "0")}${separador}${m[2].padStart(
        2,
        "0"
      )}${separador}${m[3]}`;
    }
    m = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    if (m) {
      return `${m[3].padStart(2, "0")}${separador}${m[2].padStart(
        2,
        "0"
      )}${separador}${m[1]}`;
    }
    return str;
  }

  // =========================================================================
  // 1. NAVEGACIÓN DE PESTAÑAS Y HOJAS BASE
  // =========================================================================
  function actualizarVisibilidadHojasBase() {
    const visible = Boolean(chkMostrarHojasOcultas && chkMostrarHojasOcultas.checked);
    document.querySelectorAll(".m3m-tab-yellow").forEach((tab) => {
      tab.classList.toggle("is-hidden-sheet", !visible);
    });
  }

  if (chkMostrarHojasOcultas) {
    chkMostrarHojasOcultas.addEventListener("change", () => {
      actualizarVisibilidadHojasBase();
      if (chkMostrarHojasOcultas.checked) {
        const barraTabs = document.getElementById("m3mTabsBar");
        if (barraTabs) barraTabs.scrollLeft = 0;
      }
    });
  }

  async function activarPestana(targetName) {
    pestanaActiva = targetName;
    document.querySelectorAll(".m3m-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.target === targetName);
    });
    document.querySelectorAll(".m3m-sheet-pane").forEach((p) => {
      p.classList.remove("active");
    });

if (targetName === "CapturaFotos") {
      document.getElementById("pane-CapturaFotos").classList.add("active");
      await cargarRegistrosCapturaPrevia();
    } else if (targetName === "Registros") {
      document.getElementById("pane-Registros").classList.add("active");
    } else if (targetName === "DB") {
      document.getElementById("pane-DB").classList.add("active");
    } else if (targetName === "MEDICOS SIN RS") {
      document.getElementById("pane-MEDICOS").classList.add("active");
    } else if (targetName === "PRIORIZADOS") {
      document.getElementById("pane-PRIORIZADOS").classList.add("active");
    } else if (targetName === "Plantilla Discrepancia") {
      renderizarVistaPlantilla(null);
      document.getElementById("pane-PlantillaVista").classList.add("active");
    } else {
      await cargarFotosDeHoja(targetName);
      renderizarVistaPlantilla(targetName);
      document.getElementById("pane-PlantillaVista").classList.add("active");
    }
  }

  document.querySelectorAll("#m3mTabsBar > .m3m-tab").forEach((btn) => {
    btn.addEventListener("click", () => activarPestana(btn.dataset.target));
  });

  // =========================================================================
  // 2. CARGA DE MAESTROS DESDE SUPABASE
  // =========================================================================
  async function cargarMaestrosDesdeSupabase() {
    try {
      const res = await window.apiPost("getMaestrosLabeling");
      if (res.ok) {
        listaPriorizados = res.priorizados || [];
        listaMedicosSinRsRows = res.medicosSinRs || [];
        setMedicosSinRS = new Set(
          listaMedicosSinRsRows.map((m) => String(m.sku || "").trim().toUpperCase())
        );
        renderizarHojasMaestras();
      }
    } catch (err) {
      console.warn("Error cargando maestros:", err);
    }
  }

  const getSetPriorizados = () =>
    new Set(listaPriorizados.map((x) => String(x.id_3m || "").trim().toUpperCase()));

  // =========================================================================
  // 3. BOTÓN 1: IMPORTAR DISCREPANCIA (Hoja1 -> Registros + Clasificar)
  // =========================================================================
  inputExcelOrigen.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    inputExcelOrigen.value = "";
    if (!file) return;

    try {
      mostrarCargando("Cargando...", "Leyendo archivo Excel y validando 'Hoja1'.");
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, {
        type: "array",
        cellText: true,
        cellDates: false
      });
      const wsOrigen = wb.Sheets["Hoja1"];
      if (!wsOrigen) {
        return mostrarErrorEstado(
          "Hoja no encontrada",
          "El archivo seleccionado no contiene una hoja llamada 'Hoja1'."
        );
      }

      const matriz = XLSX.utils.sheet_to_json(wsOrigen, {
        header: 1,
        raw: false,
        defval: ""
      });
      if (matriz.length <= 1) {
        return mostrarErrorEstado(
          "Sin registros",
          "No hay registros para copiar en la 'Hoja1'."
        );
      }

const rangeOrigen = wsOrigen["!ref"] ? XLSX.utils.decode_range(wsOrigen["!ref"]) : { s: { r: 0, c: 0 } };

      const leerFechaExactaDDMMYYYY = (ws, filaIdx, colIdx, fallbackTexto) => {
        const ref = XLSX.utils.encode_cell({
          r: rangeOrigen.s.r + filaIdx,
          c: rangeOrigen.s.c + colIdx
        });
        const cell = ws[ref];

        // 1) Número serial de Excel
        if (cell && cell.t === "n" && typeof cell.v === "number") {
          const parsed = XLSX.SSF.parse_date_code(cell.v);
          if (parsed && parsed.y && parsed.m && parsed.d) {
            return `${String(parsed.d).padStart(2, "0")}/${String(parsed.m).padStart(2, "0")}/${parsed.y}`;
          }
        }

        // 2) Objeto Date de JS (si cellDates está activo)
        if (cell && cell.v instanceof Date && !isNaN(cell.v.getTime())) {
          const dd = String(cell.v.getUTCDate()).padStart(2, "0");
          const mm = String(cell.v.getUTCMonth() + 1).padStart(2, "0");
          const yyyy = cell.v.getUTCFullYear();
          return `${dd}/${mm}/${yyyy}`;
        }

        // 3) Texto en MM/DD/AA o MM/DD/AAAA (ej. "11/20/26" -> "20/11/2026")
        const txt = String(fallbackTexto ?? "").trim();
        const mCorto = txt.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
        if (mCorto) {
          let p1 = parseInt(mCorto[1], 10);
          let p2 = parseInt(mCorto[2], 10);
          let yyyy = mCorto[3].length === 2 ? `20${mCorto[3]}` : mCorto[3];
          // Si viene en formato US (MM/DD/AA como 11/20/26), invertir a DD/MM/AAAA
          if (p2 > 12 && p1 <= 12) {
            return `${String(p2).padStart(2, "0")}/${String(p1).padStart(2, "0")}/${yyyy}`;
          }
          return `${String(p1).padStart(2, "0")}/${String(p2).padStart(2, "0")}/${yyyy}`;
        }

        return normalizarFechaExcel(fallbackTexto, "/");
      };

      const setPrio = getSetPriorizados();
      const filasMapeadas = [];

      for (let r = 1; r < matriz.length; r++) {
        const row = matriz[r];
        const colA = String(row[0] ?? "").trim();
        if (!colA) continue;

        const loteTextoVisible = String(row[6] ?? "").trim();
        const skuValor = String(row[7] ?? "").trim();
        const clasificacionP = setMedicosSinRS.has(skuValor.toUpperCase())
          ? "MEDICO SIN RS"
          : "NO MEDICO";

        filasMapeadas.push({
          fila_excel: r + 1,
          col_a_nro: colA,
          col_b_area: String(row[1] ?? "").trim(),
          col_c_fecha: leerFechaExactaDDMMYYYY(wsOrigen, r, 2, row[2]),
          col_d_traspaso: String(row[4] ?? "").trim(),
          col_e_embarque: String(row[5] ?? "").trim(),
          col_f_lote: loteTextoVisible,
          col_g_sku: skuValor,
          col_h_descripcion: String(row[8] ?? "").trim(),
          col_i_um: String(row[9] ?? "").trim(),
          col_j_stock: String(row[10] ?? "").trim(),
          col_k_vencimiento: leerFechaExactaDDMMYYYY(wsOrigen, r, 11, row[11]),
          col_l_cod_discrepancia: String(row[13] ?? "").trim(),
          col_m_desc_problema: String(row[14] ?? "").trim(),
          col_p_tipo_medico: clasificacionP,
          col_q_nro_reporte: "",
          es_priorizado: setPrio.has(skuValor.toUpperCase()),
          plantilla_generada: false
        });
      }
      mostrarCargando(
        "Cargando...",
        "Importando registros y clasificando en Columna P."
      );
      const res = await window.apiPost("importarRegistrosLabeling", {
        filas: filasMapeadas
      });
      if (!res.ok) throw new Error(res.message);

      await cargarEstadoDesdeSupabase();
      await activarPestana("Registros");
      mostrarCompletado(
        "Importación Completada",
        `Se importaron ${filasMapeadas.length} filas y se clasificó la Columna P correctamente.`
      );
    } catch (err) {
      mostrarErrorEstado("Error al importar", err.message);
    }
  });

  // =========================================================================
  // 4. BOTÓN 2: GENERAR NRO REPORTE
  // =========================================================================
  btnGenerarNroReporte.addEventListener("click", async () => {
    if (hojaRegistros.length === 0) {
      return mostrarErrorEstado(
        "Sin datos",
        "No hay datos en la hoja 'Registros'. Primero importe un archivo Excel."
      );
    }

    for (const reg of hojaRegistros) {
      if (String(reg.col_e_embarque || "").trim() !== "") {
        const tipoP = String(reg.col_p_tipo_medico || "").trim().toUpperCase();
        if (tipoP !== "NO MEDICO" && tipoP !== "MEDICO SIN RS") {
          return mostrarErrorEstado(
            "Validación Detenida",
            `Error en la fila ${reg.fila_excel}.\nEl valor en la columna P es: '${tipoP}'.\nSolo se permite 'NO MEDICO' o 'MEDICO SIN RS'.`
          );
        }
      }
    }

    try {
      mostrarCargando(
        "Cargando...",
        "Calculando correlativos y actualizando la base de datos."
      );

      const filasDB_B = hojaDB.filter((d) => d.tipo_columna === "B");
      const filasDB_C = hojaDB.filter((d) => d.tipo_columna === "C");

      let maxNoMedico =
        filasDB_B.length > 0
          ? parseInt(String(filasDB_B[filasDB_B.length - 1].valor_reporte).slice(0, 4), 10) || 0
          : 0;
      let maxMedico =
        filasDB_C.length > 0
          ? parseInt(String(filasDB_C[filasDB_C.length - 1].valor_reporte).slice(0, 4), 10) || 0
          : 0;

      const dictAsignados = new Map();
      const nuevosDB = [];
      const actualizacionesRegistros = [];
      let duplicados = 0;
      let nuevosB = 0;
      let nuevosC = 0;

      for (const reg of hojaRegistros) {
        const claveE = String(reg.col_e_embarque || "").trim();
        if (!claveE) continue;

        const tipoP = String(reg.col_p_tipo_medico || "").trim().toUpperCase();
        const colDestino = tipoP === "NO MEDICO" ? "B" : "C";
        let reporteAsignado = "";

        if (dictAsignados.has(claveE)) {
          reporteAsignado = dictAsignados.get(claveE);
          duplicados++;
        } else {
          const listaBusqueda = colDestino === "B" ? filasDB_B : filasDB_C;
          const sufijoBuscado = (` COSTO ${claveE}`).toUpperCase();
          const encontrado = listaBusqueda.find((item) =>
            String(item.valor_reporte || "").toUpperCase().endsWith(sufijoBuscado)
          );

          if (encontrado) {
            reporteAsignado = encontrado.valor_reporte;
            dictAsignados.set(claveE, reporteAsignado);
            duplicados++;
          } else {
            let nroFormateado = "";
            let corrNum = 0;
            if (colDestino === "B") {
              maxNoMedico++;
              corrNum = maxNoMedico;
              nroFormateado = String(maxNoMedico).padStart(4, "0");
            } else {
              maxMedico++;
              corrNum = maxMedico;
              nroFormateado = String(maxMedico).padStart(4, "0");
            }

            const fechaFormateada = normalizarFechaExcel(reg.col_c_fecha, "-");
            reporteAsignado = `${nroFormateado}_${fechaFormateada} COSTO ${claveE}`;
            dictAsignados.set(claveE, reporteAsignado);

            nuevosDB.push({
              tipo_columna: colDestino,
              correlativo: corrNum,
              valor_reporte: reporteAsignado,
              reemplazado_1111: false
            });

            if (colDestino === "B") nuevosB++;
            else nuevosC++;
          }
        }

        reg.col_q_nro_reporte = reporteAsignado;
        actualizacionesRegistros.push({
          id: reg.id,
          col_p_tipo_medico: tipoP,
          col_q_nro_reporte: reporteAsignado
        });
      }

      const res = await window.apiPost("guardarCorrelativosLabeling", {
        actualizacionesRegistros,
        nuevosDB
      });
      if (!res.ok) throw new Error(res.message);

      await cargarEstadoDesdeSupabase();
      mostrarCompletado(
        "N° Reportes Generados",
        `Nuevos NO MEDICO: ${nuevosB}\nNuevos MEDICO SIN RS: ${nuevosC}\nDuplicados agrupados: ${duplicados}`
      );
    } catch (err) {
      mostrarErrorEstado("Error al generar N° Reporte", err.message);
    }
  });

  // =========================================================================
  // 5. BOTÓN 3: GENERAR PLANTILLAS Y ACTUALIZAR DB A COSTO 1111
  // =========================================================================
  btnGenerarPlantillas.addEventListener("click", async () => {
    if (hojaRegistros.length === 0) {
      return mostrarErrorEstado("Sin datos", "No hay registros cargados.");
    }

    for (const r of hojaRegistros) {
      if (String(r.col_e_embarque || "").trim() !== "") {
        if (
          !String(r.col_p_tipo_medico || "").trim() ||
          !String(r.col_q_nro_reporte || "").trim()
        ) {
          return mostrarErrorEstado(
            "Datos Incompletos",
            `La FILA ${r.fila_excel} no tiene dato en la columna P (Tipo) o en la columna Q (Nro de Reporte).`
          );
        }
      }
    }

    try {
      mostrarCargando(
        "Cargando...",
        "Generando hojas de reporte y actualizando códigos en DB."
      );

      const clavesUnicas = [];
      const prefijosHojas = [];
      hojaRegistros.forEach((r) => {
        const clave = String(r.col_e_embarque || "").trim();
        if (clave && !clavesUnicas.includes(clave)) {
          clavesUnicas.push(clave);
          prefijosHojas.push(
            clave.replace(/\//g, "-").slice(0, 31).trim().slice(0, 4)
          );
        }
      });

      const res = await window.apiPost("confirmarPlantillasYActualizarDB", {
        prefijosHojas
      });
      if (!res.ok) throw new Error(res.message);

      await cargarEstadoDesdeSupabase();
      if (clavesUnicas.length > 0) {
        await activarPestana(clavesUnicas[0].replace(/\//g, "-").slice(0, 31));
      }
      mostrarCompletado(
        "Reporte Generado",
        `Se generaron ${clavesUnicas.length} hojas y se actualizaron ${res.reemplazos} códigos en DB a COSTO 1111.`
      );
    } catch (err) {
      mostrarErrorEstado("Error al generar reporte", err.message);
    }
  });

  // =========================================================================
  // 6. CAPTURA DE FOTO POR SKU (CÁMARA NATIVA iOS/ANDROID + COMPRESIÓN KB)
  // =========================================================================
  function abrirModalCapturaSku(hojaNombre, itemNro, sku) {
    targetSkuContext = { hojaNombre, itemNro, sku };
    document.getElementById(
      "modalCapturaTitulo"
    ).textContent = `ITEM #${itemNro} | SKU ${sku}`;
    modalCapturaSku.style.display = "flex";
  }

  document
    .getElementById("btnCerrarModalCaptura")
    .addEventListener("click", () => {
      modalCapturaSku.style.display = "none";
    });

  document.getElementById("btnAbrirCamaraNativa").addEventListener("click", () => {
    modalCapturaSku.style.display = "none";
    inputCamaraSku.click();
  });

  document.getElementById("btnAbrirGaleriaSku").addEventListener("click", () => {
    modalCapturaSku.style.display = "none";
    inputGaleriaSku.click();
  });

  async function comprimirImagenEnKb(fileOrBlob, maxAncho = 1100, calidad = 0.80) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(fileOrBlob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.width;
        let h = img.height;
        if (w > maxAncho) {
          h = Math.round((h * maxAncho) / w);
          w = maxAncho;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error("No se pudo comprimir la imagen."));
            resolve({ blob, imgElement: img });
          },
          "image/jpeg",
          calidad
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Formato de imagen no válido."));
      };
      img.src = url;
    });
  }

  async function manejarArchivosSku(fileList) {
    if (!fileList || fileList.length === 0 || !targetSkuContext) return;
    const { hojaNombre, itemNro, sku } = targetSkuContext;

    try {
      mostrarCargando(
        "Cargando...",
        `Comprimiendo y guardando foto del ITEM #${itemNro} (SKU ${sku})...`
      );

      let ultimaFotoGuardada = null;
      for (const file of Array.from(fileList)) {
        const { blob } = await comprimirImagenEnKb(file);
        ultimaFotoGuardada = await subirFotoComprimidaASupabase(
          blob,
          hojaNombre,
          itemNro,
          sku,
          null
        );
      }

      inputCamaraSku.value = "";
      inputGaleriaSku.value = "";
      await cargarFotosDeHoja(hojaNombre);
      renderizarVistaPlantilla(hojaNombre);

      mostrarCompletado(
        "Foto Guardada",
        `Fotografía registrada para el ITEM #${itemNro} (SKU ${sku}).`
      );

      if (fileList.length === 1 && ultimaFotoGuardada) {
        const deseaFlecha = await mostrarConfirmacionConLogo(
          "Flecha Roja",
          "¿Deseas agregar una flecha roja señalando alguna parte de esta foto ahora?",
          "Agregar Flecha"
        );
        if (deseaFlecha) {
          abrirEditorFlecha(ultimaFotoGuardada);
        }
      }
    } catch (err) {
      mostrarErrorEstado("Error al guardar foto", err.message);
    }
  }

  inputCamaraSku.addEventListener("change", (e) =>
    manejarArchivosSku(e.target.files)
  );
  inputGaleriaSku.addEventListener("change", (e) =>
    manejarArchivosSku(e.target.files)
  );

  async function subirFotoComprimidaASupabase(
    blob,
    hojaNombre,
    itemNro,
    sku,
    existingId
  ) {
    const db = window.getSupabaseClient();
    const hojaSlug = hojaNombre.replace(/[^a-zA-Z0-9_-]/g, "_");
    const skuSlug = String(sku).replace(/[^a-zA-Z0-9_-]/g, "");
    const fileName = `${hojaSlug}_ITEM${itemNro}_${skuSlug}_${Date.now()}.jpg`;

    const { error: upErr } = await db.storage
      .from("fotos-labeling-hojas")
      .upload(fileName, blob, { contentType: "image/jpeg", upsert: true });

    if (upErr) throw new Error("Error subiendo foto: " + upErr.message);

    const { data: pubData } = db.storage
      .from("fotos-labeling-hojas")
      .getPublicUrl(fileName);

    const res = await window.apiPost("saveLabelingFoto", {
      id: existingId,
      hoja_nombre: hojaNombre,
      item_nro: itemNro,
      sku,
      foto_path: fileName,
      foto_url: pubData.publicUrl
    });

    if (!res.ok) throw new Error(res.message);
    return (
      res.foto || {
        id: existingId,
        hoja_nombre: hojaNombre,
        item_nro: itemNro,
        sku,
        foto_path: fileName,
        foto_url: pubData.publicUrl
      }
    );
  }

  // =========================================================================
  // 7. EDITOR DE FLECHA ROJA (DURANTE LA FOTO O POSTERIOR)
  // =========================================================================
  function abrirEditorFlecha(fotoObj) {
    fotoEditandoContext = fotoObj;
    flechasDibujadas = [];
    trazoActual = null;
    document.getElementById(
      "modalFlechaTitulo"
    ).textContent = `Flecha Roja — ITEM #${fotoObj.item_nro} | SKU ${fotoObj.sku}`;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const maxW = 600;
      const escala = img.width > maxW ? maxW / img.width : 1;
      canvasEditor.width = Math.round(img.width * escala);
      canvasEditor.height = Math.round(img.height * escala);
      canvasEditor._imgBase = img;
      redibujarCanvasFlechas();
      modalEditorFlecha.style.display = "flex";
    };
    img.src = fotoObj.foto_url;
  }

  function dibujarFlechaRoja(ctx, x1, y1, x2, y2) {
    const headLen = Math.max(14, Math.hypot(x2 - x1, y2 - y1) * 0.22);
    const angle = Math.atan2(y2 - y1, x2 - x1);

    ctx.save();
    ctx.strokeStyle = "#dc2626";
    ctx.fillStyle = "#dc2626";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLen * Math.cos(angle - Math.PI / 6),
      y2 - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      x2 - headLen * Math.cos(angle + Math.PI / 6),
      y2 - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function redibujarCanvasFlechas() {
    if (!canvasEditor._imgBase) return;
    ctxEditor.clearRect(0, 0, canvasEditor.width, canvasEditor.height);
    ctxEditor.drawImage(
      canvasEditor._imgBase,
      0,
      0,
      canvasEditor.width,
      canvasEditor.height
    );

    flechasDibujadas.forEach((f) =>
      dibujarFlechaRoja(ctxEditor, f.x1, f.y1, f.x2, f.y2)
    );
    if (trazoActual) {
      dibujarFlechaRoja(
        ctxEditor,
        trazoActual.x1,
        trazoActual.y1,
        trazoActual.x2,
        trazoActual.y2
      );
    }
  }

  function obtenerCoordsCanvas(e) {
    const rect = canvasEditor.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvasEditor.width,
      y: ((clientY - rect.top) / rect.height) * canvasEditor.height
    };
  }

  canvasEditor.addEventListener("pointerdown", (e) => {
    dibujandoFlecha = true;
    const pt = obtenerCoordsCanvas(e);
    trazoActual = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
  });

  canvasEditor.addEventListener("pointermove", (e) => {
    if (!dibujandoFlecha || !trazoActual) return;
    const pt = obtenerCoordsCanvas(e);
    trazoActual.x2 = pt.x;
    trazoActual.y2 = pt.y;
    redibujarCanvasFlechas();
  });

  window.addEventListener("pointerup", () => {
    if (dibujandoFlecha && trazoActual) {
      if (
        Math.hypot(trazoActual.x2 - trazoActual.x1, trazoActual.y2 - trazoActual.y1) > 8
      ) {
        flechasDibujadas.push(trazoActual);
      }
      trazoActual = null;
      dibujandoFlecha = false;
      redibujarCanvasFlechas();
    }
  });

  document.getElementById("btnDeshacerFlecha").addEventListener("click", () => {
    flechasDibujadas.pop();
    redibujarCanvasFlechas();
  });

  document.getElementById("btnLimpiarFlechas").addEventListener("click", () => {
    flechasDibujadas = [];
    redibujarCanvasFlechas();
  });

  document
    .getElementById("btnCerrarEditorFlecha")
    .addEventListener("click", () => {
      modalEditorFlecha.style.display = "none";
    });

  document
    .getElementById("btnGuardarFotoEditada")
    .addEventListener("click", async () => {
      if (!fotoEditandoContext) return;
      try {
        modalEditorFlecha.style.display = "none";
        mostrarCargando("Cargando...", "Guardando imagen con flecha roja...");

        canvasEditor.toBlob(
          async (blob) => {
            try {
              const comprimida = await comprimirImagenEnKb(blob);
              await subirFotoComprimidaASupabase(
                comprimida.blob,
                fotoEditandoContext.hoja_nombre,
                fotoEditandoContext.item_nro,
                fotoEditandoContext.sku,
                fotoEditandoContext.id
              );
              await cargarFotosDeHoja(fotoEditandoContext.hoja_nombre);
              renderizarVistaPlantilla(fotoEditandoContext.hoja_nombre);
              mostrarCompletado(
                "Foto Actualizada",
                `La foto del ITEM #${fotoEditandoContext.item_nro} se guardó con la flecha roja.`
              );
            } catch (errInner) {
              mostrarErrorEstado("Error al guardar foto", errInner.message);
            }
          },
          "image/jpeg",
          0.75
        );
      } catch (err) {
        mostrarErrorEstado("Error al guardar foto", err.message);
      }
    });

  // =========================================================================
  // 8. CARPETA .ZIP CON UN EXCEL (.XLSX) POR HOJA Y UN PDF HORIZONTAL POR HOJA
  // =========================================================================
  async function construirWorkbookHoja3M(nombreHoja, filasHoja, fotosHoja) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(nombreHoja.slice(0, 31), {
      pageSetup: {
        orientation: "landscape",
        paperSize: 9,
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0
      },
      headerFooter: {
        oddFooter:
          "&LREPORTE DE DISCREPANCIAS NIVEL 2 ANDINA - 3M&CPágina &P de &N&R&D"
      }
    });

    const thinBorder = {
      top: { style: "thin", color: { argb: "FF000000" } },
      left: { style: "thin", color: { argb: "FF000000" } },
      bottom: { style: "thin", color: { argb: "FF000000" } },
      right: { style: "thin", color: { argb: "FF000000" } }
    };

    sheet.columns = [
      { width: 8 },  // A
      { width: 16 }, // B: Embarque
      { width: 15 }, // C: SKU
      { width: 36 }, // D: Descripción
      { width: 9 },  // E: UM
      { width: 11 }, // F: Cantidad
      { width: 14 }, // G: Lote
      { width: 15 }, // H: Fecha Vencimiento
      { width: 12 }, // I: Traspaso
      { width: 14 }, // J: Codigo de Discrepancia
      { width: 18 }, // K: Descripción del problema
      { width: 18 }  // L: Descripción del problema
    ];

    sheet.mergeCells("B2:B5");
    sheet.mergeCells("C2:G5");
    sheet.getCell("B2").value = "3M";
    sheet.getCell("B2").font = {
      name: "Arial Black",
      size: 26,
      bold: true,
      color: { argb: "FFE60000" }
    };
    sheet.getCell("B2").alignment = { horizontal: "center", vertical: "middle" };

    sheet.getCell("C2").value = "REPORTE DE DISCREPANCIAS NIVEL 2 ANDINA";
    sheet.getCell("C2").font = { name: "Calibri", size: 15, bold: true };
    sheet.getCell("C2").alignment = { horizontal: "center", vertical: "middle" };

    const metaRows = [
      [2, "Código:", "3MLATAM-AND-RFO-854014"],
      [3, "Revisión:", "1"],
      [4, "Fecha de vigencia:", "4/10/2022"],
      [5, "Fecha de sustitución:", "Nuevo"]
    ];
    metaRows.forEach(([rNum, lbl, val]) => {
      sheet.getCell(rNum, 10).value = lbl;
      sheet.getCell(rNum, 10).font = { bold: true, size: 10 };
      sheet.getCell(rNum, 10).alignment = { horizontal: "center", vertical: "middle" };

      sheet.mergeCells(`K${rNum}:L${rNum}`);
      sheet.getCell(rNum, 11).value = val;
      sheet.getCell(rNum, 11).font = { bold: true, size: 10 };
      sheet.getCell(rNum, 11).alignment = { horizontal: "center", vertical: "middle" };
    });

    for (let r = 2; r <= 5; r++) {
      for (let c = 2; c <= 12; c++) {
        sheet.getCell(r, c).border = thinBorder;
      }
    }

    sheet.getCell("C7").value = "PROCESO:";
    sheet.getCell("C7").font = { bold: true, size: 10 };
    sheet.getCell("C7").alignment = { horizontal: "center", vertical: "middle" };
    sheet.mergeCells("D7:E7");
    sheet.getCell("D7").value = "LABORATORIO/LABELING";
    sheet.getCell("D7").font = { bold: true, size: 10 };
    sheet.getCell("D7").alignment = { horizontal: "center", vertical: "middle" };

    sheet.getCell("C8").value = "SITE:";
    sheet.getCell("C8").font = { bold: true, size: 10 };
    sheet.getCell("C8").alignment = { horizontal: "center", vertical: "middle" };
    sheet.mergeCells("D8:E8");
    sheet.getCell("D8").value = "CHILCA";
    sheet.getCell("D8").font = { bold: true, size: 10 };
    sheet.getCell("D8").alignment = { horizontal: "center", vertical: "middle" };

    sheet.getCell("J7").value = "Número de reporte";
    sheet.getCell("J7").font = { bold: true, size: 10 };
    sheet.getCell("J7").alignment = { horizontal: "center", vertical: "middle" };
    sheet.mergeCells("K7:L7");
    sheet.getCell("K7").value = filasHoja[0]?.col_q_nro_reporte || "";
    sheet.getCell("K7").font = { bold: true, size: 10 };
    sheet.getCell("K7").alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true
    };

    sheet.getCell("J8").value = "Fecha";
    sheet.getCell("J8").font = { bold: true, size: 10 };
    sheet.getCell("J8").alignment = { horizontal: "center", vertical: "middle" };
    sheet.mergeCells("K8:L8");
    sheet.getCell("K8").value = fechaHoyDDMMYYYY();
    sheet.getCell("K8").font = { bold: true, size: 10 };
    sheet.getCell("K8").alignment = { horizontal: "center", vertical: "middle" };

    [7, 8].forEach((r) => {
      [3, 4, 5, 10, 11, 12].forEach((c) => {
        sheet.getCell(r, c).border = thinBorder;
      });
    });

    const filaCab = 10;
    const headers10 = [
      [2, "Embarque"],
      [3, "SKU"],
      [4, "Descripción"],
      [5, "UM"],
      [6, "Cantidad"],
      [7, "Lote"],
      [8, "Fecha Vencimiento"],
      [9, "Traspaso"],
      [10, "Codigo de Discrepancia"]
    ];
    headers10.forEach(([colIdx, titulo]) => {
      const cell = sheet.getCell(filaCab, colIdx);
      cell.value = titulo;
      cell.font = { bold: true, size: 10 };
      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true
      };
      cell.border = thinBorder;
    });
    sheet.mergeCells(`K${filaCab}:L${filaCab}`);
    sheet.getCell(`K${filaCab}`).value = "Descripción del problema";
    sheet.getCell(`K${filaCab}`).font = { bold: true, size: 10 };
    sheet.getCell(`K${filaCab}`).alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true
    };
    sheet.getCell(filaCab, 11).border = thinBorder;
    sheet.getCell(filaCab, 12).border = thinBorder;
    sheet.getRow(filaCab).height = 24;

    const setPrio = getSetPriorizados();
    let currentRow = 11;
    filasHoja.forEach((reg) => {
      const rowObj = sheet.getRow(currentRow);
      rowObj.height = 22;

      const vals = [
        [2, reg.col_e_embarque],
        [3, reg.col_g_sku],
        [4, reg.col_h_descripcion],
        [5, reg.col_i_um],
        [6, reg.col_j_stock],
        [7, String(reg.col_f_lote || "")],
        [8, reg.col_k_vencimiento],
        [9, reg.col_d_traspaso],
        [10, reg.col_l_cod_discrepancia]
      ];

      vals.forEach(([colIdx, v]) => {
        const cell = sheet.getCell(currentRow, colIdx);
        cell.value = v;
        cell.font = { size: 9 };
        cell.alignment = {
          horizontal: "center",
          vertical: "middle",
          wrapText: true
        };
        cell.border = thinBorder;

        if (colIdx === 7) {
          cell.numFmt = "@";
        }
        if (
          colIdx === 3 &&
          setPrio.has(String(reg.col_g_sku || "").trim().toUpperCase())
        ) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFFFF2CC" }
          };
          cell.font = { size: 9, bold: true };
        }
      });

      sheet.mergeCells(`K${currentRow}:L${currentRow}`);
      const descCell = sheet.getCell(`K${currentRow}`);
      descCell.value = reg.col_m_desc_problema;
      descCell.font = { size: 9 };
      descCell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true
      };
      sheet.getCell(currentRow, 11).border = thinBorder;
      sheet.getCell(currentRow, 12).border = thinBorder;

      currentRow++;
    });

    if (fotosHoja.length > 0) {
      // Estampa insignia compacta "ITEM #X" en la esquina superior izquierda sin usar texto en celdas
      const generarImagenConBadgeItem = async (url, itemNro) => {
        try {
          const resp = await fetch(url);
          const blobOrigen = await resp.blob();
          const objUrl = URL.createObjectURL(blobOrigen);

          return await new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              URL.revokeObjectURL(objUrl);
              const canvas = document.createElement("canvas");
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext("2d");
              ctx.drawImage(img, 0, 0);

              const fontSize = Math.max(18, Math.round(img.width * 0.048));
              ctx.font = `bold ${fontSize}px Calibri, Arial, sans-serif`;
              const texto = `ITEM #${itemNro}`;
              const padX = Math.round(fontSize * 0.55);
              const padY = Math.round(fontSize * 0.35);
              const boxW = ctx.measureText(texto).width + padX * 2;
              const boxH = fontSize + padY * 2;

              ctx.fillStyle = "rgba(7, 43, 92, 0.88)";
              ctx.fillRect(0, 0, boxW, boxH);
              ctx.fillStyle = "#FFFFFF";
              ctx.textBaseline = "top";
              ctx.fillText(texto, padX, padY);

              canvas.toBlob(
                async (b) => resolve(b ? await b.arrayBuffer() : await blobOrigen.arrayBuffer()),
                "image/jpeg",
                0.85
              );
            };
            img.onerror = async () => {
              URL.revokeObjectURL(objUrl);
              resolve(await blobOrigen.arrayBuffer());
            };
            img.src = objUrl;
          });
        } catch {
          const resp = await fetch(url);
          return await resp.arrayBuffer();
        }
      };

      // Ordenar fotos por ITEM # ascendente para tabulación secuencial limpia
      const fotosOrdenadas = [...fotosHoja].sort(
        (a, b) => (Number(a.item_nro) || 0) - (Number(b.item_nro) || 0)
      );

      // Fila separadora debajo de la tabla principal
      sheet.getRow(currentRow).height = 14;
      const filaInicioFotos = currentRow + 1; // Fila Excel (1-based) donde inicia la 1ra línea de fotos

      // Distribuir 5 slots equidistantes en unidades de ancho de columna Excel (B..L = 178 unidades)
      // con tamaño estandarizado (206 x 142 px) para garantizar separación uniforme sin superposición
      const anchosCharsCols = sheet.columns.map((c) => c.width || 10);
      const offsetsCharsDesdeColB = [0.5, 36.5, 72.5, 108.5, 144.5];
      const columnasAncla = offsetsCharsDesdeColB.map((targetChars) => {
        let acumChars = 0;
        for (let cIdx = 1; cIdx < anchosCharsCols.length; cIdx++) {
          const wCol = anchosCharsCols[cIdx];
          if (acumChars + wCol > targetChars) {
            return Number((cIdx + (targetChars - acumChars) / wCol).toFixed(3));
          }
          acumChars += wCol;
        }
        return 10.14;
      });

      const colsPorFila = columnasAncla.length; // 5 fotos por línea horizontal
      const imgW = 206; // Ancho fijo estandarizado con separación simétrica entre fotos
      const imgH = 142; // Alto fijo estandarizado proporcional (106.5 pt)
      const filasImagen = 8; // 8 filas x 18 pt = 144 pt (192 px) > 142 px de imagen
      const filasSeparador = 1; // 1 fila vacía de separación entre líneas de fotos
      const filasPorBloqueFoto = filasImagen + filasSeparador; // 9 filas por bloque

      const totalLineasFotos = Math.ceil(fotosOrdenadas.length / colsPorFila);

      for (let linea = 0; linea < totalLineasFotos; linea++) {
        const inicioLinea1Based = filaInicioFotos + linea * filasPorBloqueFoto;
        for (let offset = 0; offset < filasImagen; offset++) {
          sheet.getRow(inicioLinea1Based + offset).height = 18;
        }
        sheet.getRow(inicioLinea1Based + filasImagen).height = 16;
      }

      for (let i = 0; i < fotosOrdenadas.length; i++) {
        const fObj = fotosOrdenadas[i];
        const colSlot = i % colsPorFila;
        const rowSlot = Math.floor(i / colsPorFila);

        const tlCol = columnasAncla[colSlot];
        const filaAncla1Based = filaInicioFotos + rowSlot * filasPorBloqueFoto;
        const tlRow = filaAncla1Based - 1 + 0.08;

        // Nota discreta en la celda superior izquierda del bloque con el SKU completo
        const anchorCell = sheet.getCell(filaAncla1Based, Math.floor(tlCol) + 1);
        if (!anchorCell.note) {
          anchorCell.note = `ITEM #${fObj.item_nro} - SKU: ${fObj.sku}`;
        }

        try {
          const buf = await generarImagenConBadgeItem(fObj.foto_url, fObj.item_nro);
          const imgId = workbook.addImage({ buffer: buf, extension: "jpeg" });
          // Tamaño fijo estandarizado (ext) + cuadrícula de 10 filas: sin estiramientos ni superposición
          sheet.addImage(imgId, {
            tl: { col: tlCol, row: tlRow },
            ext: { width: imgW, height: imgH },
            editAs: "oneCell"
          });
        } catch (e) {
          console.warn("Error incrustando foto en Excel:", e);
        }
      }
    }

    return workbook.xlsx.writeBuffer();
  }

  const ANIO_DESTINO_REPORTES_EXCEL = "2027";
  const RUTA_CARPETA_REPORTES_2027 =
    `C:\\Users\\AH2NAZZ\\3M\\DC ANDEAN REGION - 01. ACONDICIONADO\\09. REPORTES DE DISCREPANCIA\\${ANIO_DESTINO_REPORTES_EXCEL}`;

  function obtenerNombreCarpetaMesDinamico() {
    const meses = [
      "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
      "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"
    ];
    const hoy = new Date();
    const numMes = String(hoy.getMonth() + 1).padStart(2, "0");
    return `${numMes}. ${meses[hoy.getMonth()]}`; // Ej: "12. DICIEMBRE"
  }

  async function guardarHandleCarpetaReportes(dirHandle) {
    const db = await abrirDbHandleConsolidado();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(dirHandle, "carpeta_reportes_discrepancia_2027");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function obtenerHandleCarpetaReportesGuardado() {
    try {
      const db = await abrirDbHandleConsolidado();
      return await new Promise((resolve) => {
        const tx = db.transaction("handles", "readonly");
        const req = tx.objectStore("handles").get("carpeta_reportes_discrepancia_2027");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async function obtenerDirectorioBaseAnio(nombreCarpetaMes) {
    if (!window.showDirectoryPicker) return null;

    let dirHandle = await obtenerHandleCarpetaReportesGuardado();
    if (dirHandle) {
      try {
        let perm = await dirHandle.queryPermission({ mode: "readwrite" });
        if (perm !== "granted") {
          perm = await dirHandle.requestPermission({ mode: "readwrite" });
        }
        if (perm === "granted") {
          return dirHandle;
        }
      } catch {
        dirHandle = null;
      }
    }

    const anioDestino = ANIO_DESTINO_REPORTES_EXCEL;
    const confirmarCarpeta = await mostrarConfirmacionConLogo(
      `Vincular Carpeta Base (${anioDestino})`,
      `Seleccione la carpeta "${anioDestino}" en:\n${RUTA_CARPETA_REPORTES_2027}\n\nEl sistema creará automáticamente:\n• ${nombreCarpetaMes}\n   ├── NO MEDICO\n   └── MEDICO SIN RS\ny guardará cada Excel individualmente dentro.`,
      "Seleccionar Carpeta"
    );

    if (!confirmarCarpeta) return false; // Usuario canceló explícitamente

    try {
const pickedDir = await window.showDirectoryPicker({
        id: "m3m_reportes_disc_dir_2027",
        mode: "readwrite"
      });

      const nombreSeleccionado = String(pickedDir.name || "").trim();
      const esCarpetaPadre = nombreSeleccionado
        .toUpperCase()
        .includes("REPORTES DE DISCREPANCIA");
      if (nombreSeleccionado !== anioDestino && !esCarpetaPadre) {
        mostrarErrorEstado(
          "Carpeta incorrecta",
          `Seleccionó "${nombreSeleccionado}". Por favor seleccione la carpeta "${anioDestino}" (o la carpeta padre "09. REPORTES DE DISCREPANCIA").`
        );
        return false;
      }

await guardarHandleCarpetaReportes(pickedDir);
      return pickedDir;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return false;
      }
      console.error("[Excel 2027] Error en showDirectoryPicker:", err);
      mostrarErrorEstado(
        "No se pudo abrir el explorador",
        `No se pudo seleccionar la carpeta (${err?.name || "Error"}): ${err?.message || err}`
      );
      return false;
    }
  }

  btnExportarExcelHoja.addEventListener("click", async () => {
    const hojasGeneradas = obtenerNombresHojasGeneradas();
    if (hojasGeneradas.length === 0) {
      return mostrarErrorEstado(
        "Atención",
        "Primero genere las hojas con 'Generar Reporte'."
      );
    }

    const anioDestino = ANIO_DESTINO_REPORTES_EXCEL;
    const nombreCarpetaMes = obtenerNombreCarpetaMesDinamico();

    try {
      const dirBaseSeleccionado = await obtenerDirectorioBaseAnio(nombreCarpetaMes);
      if (dirBaseSeleccionado === false) return; // Cancelado por el usuario

      mostrarCargando(
        "Guardando Archivos Excel...",
        `Generando ${hojasGeneradas.length} Excel(s) individual(es) en "${anioDestino}\\${nombreCarpetaMes}" (NO MEDICO / MEDICO SIN RS)...`
      );

      const resFotos = await window.apiPost("listLabelingFotos");
      const todasFotos = resFotos.ok ? resFotos.fotos : [];

      // Si el navegador soporta File System Access API (Chrome/Edge en PC)
      if (dirBaseSeleccionado) {
        let dirAnio = dirBaseSeleccionado;
        // Si el usuario seleccionó la carpeta padre "09. REPORTES DE DISCREPANCIA", entrar/crear "2027"
        if (
          dirBaseSeleccionado.name !== anioDestino &&
          dirBaseSeleccionado.name.toUpperCase().includes("REPORTES DE DISCREPANCIA")
        ) {
          dirAnio = await dirBaseSeleccionado.getDirectoryHandle(anioDestino, { create: true });
        }

        // 1. Crear o abrir dinámicamente la carpeta del mes (ej. "12. DICIEMBRE", "01. ENERO")
        const dirMes = await dirAnio.getDirectoryHandle(nombreCarpetaMes, { create: true });

        // Caché de subcarpetas de clasificación ("NO MEDICO" / "MEDICO SIN RS")
        const dirsClasificacion = {};
        const detalleGuardados = [];

        for (const nombreHoja of hojasGeneradas) {
          const filasHoja = hojaRegistros.filter(
            (r) =>
              String(r.col_e_embarque || "")
                .trim()
                .replace(/\//g, "-")
                .slice(0, 31) === nombreHoja
          );
          const fotosHoja = todasFotos.filter((f) => f.hoja_nombre === nombreHoja);
          const bufferExcel = await construirWorkbookHoja3M(
            nombreHoja,
            filasHoja,
            fotosHoja
          );

          // Determinar si corresponde a "MEDICO SIN RS" o "NO MEDICO"
          const tipoP = String(filasHoja[0]?.col_p_tipo_medico || "")
            .trim()
            .toUpperCase();
          const carpetaTipo = tipoP === "MEDICO SIN RS" ? "MEDICO SIN RS" : "NO MEDICO";

          // 2. Crear o abrir dinámicamente la subcarpeta "NO MEDICO" o "MEDICO SIN RS"
          if (!dirsClasificacion[carpetaTipo]) {
            dirsClasificacion[carpetaTipo] = await dirMes.getDirectoryHandle(carpetaTipo, {
              create: true
            });
          }

          // 3. Guardar el archivo Excel individualmente
          const nombreArchivo = `${nombreHoja}.xlsx`;
          const fileHandle = await dirsClasificacion[carpetaTipo].getFileHandle(
            nombreArchivo,
            { create: true }
          );
          const writable = await fileHandle.createWritable();
          await writable.write(bufferExcel);
          await writable.close();

          detalleGuardados.push(`• ${anioDestino}\\${nombreCarpetaMes}\\${carpetaTipo}\\${nombreArchivo}`);
        }

        mostrarCompletado(
          `Archivos Excel Guardados (${anioDestino})`,
          `Se guardaron ${detalleGuardados.length} archivo(s) individualmente:\n${detalleGuardados.join("\n")}`
        );
        return;
      }

      // Fallback para navegadores móviles sin showDirectoryPicker (mantiene la estructura de carpetas en ZIP)
      const zip = new JSZip();
      for (const nombreHoja of hojasGeneradas) {
        const filasHoja = hojaRegistros.filter(
          (r) =>
            String(r.col_e_embarque || "")
              .trim()
              .replace(/\//g, "-")
              .slice(0, 31) === nombreHoja
        );
        const fotosHoja = todasFotos.filter((f) => f.hoja_nombre === nombreHoja);
        const bufferExcel = await construirWorkbookHoja3M(
          nombreHoja,
          filasHoja,
          fotosHoja
        );
        const tipoP = String(filasHoja[0]?.col_p_tipo_medico || "")
          .trim()
          .toUpperCase();
        const carpetaTipo = tipoP === "MEDICO SIN RS" ? "MEDICO SIN RS" : "NO MEDICO";
        zip.file(`${anioDestino}/${nombreCarpetaMes}/${carpetaTipo}/${nombreHoja}.xlsx`, bufferExcel);
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(zipBlob);
      link.download = `Reportes_Excel_${anioDestino}_${nombreCarpetaMes.replace(/\s+/g, "_")}.zip`;
      link.click();

      mostrarCompletado(
        `Carpeta Excel Descargada (${anioDestino})`,
        `Se generó el ZIP con la estructura ${anioDestino}\\${nombreCarpetaMes}\\(NO MEDICO / MEDICO SIN RS).`
      );
    } catch (err) {
      // Si el handle guardado en IndexedDB dejó de existir, limpiarlo para volver a pedir carpeta
      if (err && err.name === "NotFoundError") {
        await guardarHandleCarpetaReportes(null);
      }
      mostrarErrorEstado("Error al guardar archivos Excel", err.message);
    }
  });

  const ANIO_DESTINO_PDF_LABELING = "2027";
  const RUTA_CARPETA_PDF_2027 =
    `C:\\Users\\AH2NAZZ\\OneDrive - 3M\\Complaint Management Andean Region - 2026\\${ANIO_DESTINO_PDF_LABELING}`;
  const RUTA_SHAREPOINT_PDF_2026 =
    "C:\\Users\\AH2NAZZ\\3M\\Complaint Management Andean Region - 0.0 GESTION DE DISCREPANCIAS\\PERU\\NIVEL 2 - LABELING\\2026";
  async function guardarHandleCarpetaPdfPorClave(clave, dirHandle) {
    const db = await abrirDbHandleConsolidado();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(dirHandle, clave);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function obtenerHandleCarpetaPdfPorClave(clave) {
    try {
      const db = await abrirDbHandleConsolidado();
      return await new Promise((resolve) => {
        const tx = db.transaction("handles", "readonly");
        const req = tx.objectStore("handles").get(clave);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async function obtenerDirectorioBasePdfAnio(nombreCarpetaMes) {
    if (!window.showDirectoryPicker) return null;

    let dirHandle = await obtenerHandleCarpetaPdfPorClave("carpeta_pdf_labeling_2027");
    if (dirHandle) {
      try {
        let perm = await dirHandle.queryPermission({ mode: "readwrite" });
        if (perm !== "granted") {
          perm = await dirHandle.requestPermission({ mode: "readwrite" });
        }
        if (perm === "granted") {
          return dirHandle;
        }
      } catch {
        dirHandle = null;
      }
    }

    const anioDestino = ANIO_DESTINO_PDF_LABELING;
    const confirmarCarpeta = await mostrarConfirmacionConLogo(
      `Vincular Carpeta PDF 1/2 — Acceso Directo (${anioDestino})`,
      `Seleccione la carpeta "${anioDestino}" en:\n${RUTA_CARPETA_PDF_2027}\n\n(O la carpeta padre "Complaint Management Andean Region - 2026").\nEl sistema creará automáticamente:\n• ${anioDestino}\\${nombreCarpetaMes}\n   ├── NO MEDICO\n   └── MEDICO SIN RS`,
      "Seleccionar Carpeta 1"
    );

    if (!confirmarCarpeta) return false;

    try {
      const pickedDir = await window.showDirectoryPicker({
        id: "m3m_pdf_labeling_dir_2027",
        mode: "readwrite"
      });

      const nombreSeleccionado = String(pickedDir.name || "").trim();
      const upperNombre = nombreSeleccionado.toUpperCase();
      const esCarpetaPadre =
        upperNombre.includes("COMPLAINT MANAGEMENT") ||
        upperNombre.includes("LABELING");
      if (nombreSeleccionado !== anioDestino && !esCarpetaPadre) {
        mostrarErrorEstado(
          "Carpeta incorrecta",
          `Seleccionó "${nombreSeleccionado}". Por favor seleccione la carpeta "${anioDestino}" (o la carpeta padre "Complaint Management Andean Region - 2026").`
        );
        return false;
      }

      await guardarHandleCarpetaPdfPorClave("carpeta_pdf_labeling_2027", pickedDir);
      return pickedDir;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return false;
      }
      console.error("[PDF 2027] Error en showDirectoryPicker:", err);
      mostrarErrorEstado(
        "No se pudo abrir el explorador",
        `No se pudo seleccionar la carpeta (${err?.name || "Error"}): ${err?.message || err}`
      );
      return false;
    }
  }

  async function obtenerDirectorioBasePdfSharepointAnio(nombreCarpetaMes) {
    if (!window.showDirectoryPicker) return null;

    let dirHandle = await obtenerHandleCarpetaPdfPorClave("carpeta_pdf_sharepoint_gestion_anio");
    if (dirHandle) {
      try {
        let perm = await dirHandle.queryPermission({ mode: "readwrite" });
        if (perm !== "granted") {
          perm = await dirHandle.requestPermission({ mode: "readwrite" });
        }
        if (perm === "granted") {
          return dirHandle;
        }
      } catch {
        dirHandle = null;
      }
    }

    const anioActual = String(new Date().getFullYear());
    const confirmarCarpeta = await mostrarConfirmacionConLogo(
      `Vincular Carpeta PDF 2/2 — SharePoint (${anioActual})`,
      `Seleccione la carpeta "${anioActual}" de SharePoint (0.0 GESTION DE DISCREPANCIAS > PERU > NIVEL 2 - LABELING > ${anioActual}):\n${RUTA_SHAREPOINT_PDF_2026}\n\n(Si aún no la ve en su PC, pulse "Add shortcut to OneDrive" en esa carpeta de SharePoint).\nSe guardarán allí también dentro de "${nombreCarpetaMes}".`,
      "Seleccionar Carpeta 2"
    );

    if (!confirmarCarpeta) return false;

    try {
      const pickedDir = await window.showDirectoryPicker({
        id: "m3m_reportes_pdf_sp_gestion_dir",
        mode: "readwrite"
      });
      await guardarHandleCarpetaPdfPorClave("carpeta_pdf_sharepoint_gestion_anio", pickedDir);
      return pickedDir;
    } catch {
      return false;
    }
  }

  function imprimirPdfUnificadoEnPredeterminada(pdfBlob) {
    const pdfUrl = URL.createObjectURL(pdfBlob);
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "1px";
    iframe.style.height = "1px";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    iframe.style.border = "0";
    iframe.src = pdfUrl;

    iframe.onload = () => {
      setTimeout(() => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch (err) {
          console.warn("Error al invocar impresión:", err);
        }
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 60000);
      }, 450);
    };

    document.body.appendChild(iframe);
  }

  function extraerLineasVisualesTextoPdf(canvasDoc, docRect, renderScale) {
    const bloques = [];
    const walker = document.createTreeWalker(canvasDoc, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        const el = node.parentElement;
        if (!el) return NodeFilter.FILTER_REJECT;
        const tag = el.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") {
          return NodeFilter.FILTER_REJECT;
        }
        const style = window.getComputedStyle(el);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          parseFloat(style.opacity) === 0
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const range = document.createRange();
    let textNode;

    while ((textNode = walker.nextNode())) {
      const raw = textNode.nodeValue;
      const el = textNode.parentElement;
      const computed = window.getComputedStyle(el);
      const fontSizeCssPx = parseFloat(computed.fontSize) || 11;
      const isBold =
        computed.fontWeight === "bold" ||
        parseInt(computed.fontWeight, 10) >= 600;

      let lineaActual = null;

      for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        if (/\s/.test(ch) && !lineaActual) continue;

        range.setStart(textNode, i);
        range.setEnd(textNode, i + 1);
        const rects = range.getClientRects();
        if (!rects || rects.length === 0) continue;

        const r = rects[0];
        if (r.width === 0 && r.height === 0) continue;

        // Agrupar caracteres que pertenecen a la misma línea visual (soporta celdas multilínea)
        if (!lineaActual || Math.abs(r.top - lineaActual.topViewport) > 3) {
          if (lineaActual && lineaActual.texto.trim()) {
            bloques.push(lineaActual);
          }
          lineaActual = {
            texto: ch,
            leftCss: r.left - docRect.left,
            rightCss: r.right - docRect.left,
            topViewport: r.top,
            topRelCss: r.top - docRect.top,
            bottomRelCss: r.bottom - docRect.top,
            fontSizeCssPx,
            isBold
          };
        } else {
          lineaActual.texto += ch;
          if (r.left - docRect.left < lineaActual.leftCss) {
            lineaActual.leftCss = r.left - docRect.left;
          }
          if (r.right - docRect.left > lineaActual.rightCss) {
            lineaActual.rightCss = r.right - docRect.left;
          }
          if (r.bottom - docRect.top > lineaActual.bottomRelCss) {
            lineaActual.bottomRelCss = r.bottom - docRect.top;
          }
        }
      }

      if (lineaActual && lineaActual.texto.trim()) {
        bloques.push(lineaActual);
      }
    }

    return bloques.map((b) => ({
      texto: b.texto.replace(/\s+/g, " ").trim(),
      leftShotPx: b.leftCss * renderScale,
      widthShotPx: Math.max(1, (b.rightCss - b.leftCss) * renderScale),
      topShotPx: b.topRelCss * renderScale,
      bottomShotPx: b.bottomRelCss * renderScale,
      fontSizeCssPx: b.fontSizeCssPx,
      isBold: b.isBold
    }));
  }

  function renderizarCapaTextoSeleccionablePdf(
    docPdf,
    lineasTextoVisual,
    sliceTopShotPx,
    sliceBottomShotPx,
    marginX,
    marginY,
    pxPorMm,
    renderScale
  ) {
    const visiblesEnSlice = lineasTextoVisual.filter((b) => {
      const centroY = (b.topShotPx + b.bottomShotPx) / 2;
      return centroY >= sliceTopShotPx && centroY <= sliceBottomShotPx;
    });

    if (visiblesEnSlice.length === 0) return;

    docPdf.saveGraphicsState();
    for (const b of visiblesEnSlice) {
      if (!b.texto) continue;

      const xMm = marginX + b.leftShotPx / pxPorMm;
      const widthMm = b.widthShotPx / pxPorMm;
      const topMm = marginY + (b.topShotPx - sliceTopShotPx) / pxPorMm;
      const heightMm = (b.bottomShotPx - b.topShotPx) / pxPorMm;

      const fontSizePt = Math.max(
        5,
        Math.min(24, ((b.fontSizeCssPx * renderScale) / pxPorMm) * 2.83465)
      );

      docPdf.setFont("helvetica", b.isBold ? "bold" : "normal");
      docPdf.setFontSize(fontSizePt);

      const anchoNativoMm = docPdf.getTextWidth(b.texto);
      let charSpaceMm = 0;
      if (b.texto.length > 1 && anchoNativoMm > 0) {
        const diff = widthMm - anchoNativoMm;
        charSpaceMm = Math.max(-0.45, Math.min(1.5, diff / (b.texto.length - 1)));
      }

      const baselineYMm =
        topMm + Math.max(heightMm * 0.8, fontSizePt * 0.352778 * 0.82);

      docPdf.text(b.texto, xMm, baselineYMm, {
        renderingMode: "invisible",
        charSpace: charSpaceMm
      });
    }
    docPdf.setCharSpace(0);
    docPdf.restoreGraphicsState();
  }

  btnExportarPdfHorizontal.addEventListener("click", async () => {
    const hojasGeneradas = obtenerNombresHojasGeneradas();
    if (hojasGeneradas.length === 0) {
      return mostrarErrorEstado(
        "Atención",
        "Primero genere las hojas con 'Generar Reporte'."
      );
    }

    const anioActual = String(new Date().getFullYear());
    const nombreCarpetaMes = obtenerNombreCarpetaMesDinamico();
    const pestanaPrevia = pestanaActiva;
    const canvasDoc = document.getElementById("m3mDocCanvas");
    const { jsPDF } = window.jspdf;

    try {
      const dirBaseSeleccionado = await obtenerDirectorioBasePdfAnio(nombreCarpetaMes);
      if (dirBaseSeleccionado === false) return;

      const dirBaseSharepoint = await obtenerDirectorioBasePdfSharepointAnio(nombreCarpetaMes);
      if (dirBaseSharepoint === false) return;

      mostrarCargando(
        "Generando y Guardando PDFs...",
        `Creando ${hojasGeneradas.length} PDF(s) seleccionables en "${ANIO_DESTINO_PDF_LABELING}\\${nombreCarpetaMes}" (Acceso Directo) y "${nombreCarpetaMes}" (SharePoint 0.0 Gestión)...`
      );

      const resolverSubcarpetaMes = async (dirBase, anioObjetivo, forzarSubcarpetaAnio = false) => {
        if (!dirBase) return null;
        let dirAnio = dirBase;
        if (
          dirBase.name !== anioObjetivo &&
          (forzarSubcarpetaAnio || dirBase.name.toUpperCase().includes("LABELING"))
        ) {
          dirAnio = await dirBase.getDirectoryHandle(anioObjetivo, { create: true });
        }
        return await dirAnio.getDirectoryHandle(nombreCarpetaMes, { create: true });
      };

      const dirMes = await resolverSubcarpetaMes(
        dirBaseSeleccionado,
        ANIO_DESTINO_PDF_LABELING,
        true
      );
      const dirMesSharepoint = await resolverSubcarpetaMes(
        dirBaseSharepoint,
        anioActual,
        false
      );

      const dirsClasificacionPdf = {};
      const dirsClasificacionPdfSp = {};
      const zipFallback = dirMes ? null : new JSZip();

      const pdfImpresionUnificado = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });
      let paginaGlobalImpresion = 0;
      let totalNoMedicoPdf = 0;
      let totalMedicoSinRsPdf = 0;

      canvasDoc.classList.add("is-export-mode");
      const renderScale = 2.5;

      for (const nombreHoja of hojasGeneradas) {
        await activarPestana(nombreHoja);
        await new Promise((r) => setTimeout(r, 150));

        const docRect = canvasDoc.getBoundingClientRect();
        const lineasTextoVisual = extraerLineasVisualesTextoPdf(
          canvasDoc,
          docRect,
          renderScale
        );

        const puntosCorteSeguro = new Set([0]);
        const selectoresBloques = [
          ".m3m-template-header",
          ".m3m-subhead-row",
          ".m3m-template-grid thead",
          "#tplTablaBody tr",
          ".m3m-photos-header",
          ".m3m-photo-card"
        ];

        canvasDoc.querySelectorAll(selectoresBloques.join(",")).forEach((el) => {
          const r = el.getBoundingClientRect();
          const topPx = Math.max(0, Math.floor((r.top - docRect.top) * renderScale));
          const bottomPx = Math.ceil((r.bottom - docRect.top) * renderScale);
          if (topPx > 0) puntosCorteSeguro.add(topPx);
          if (bottomPx > 0) puntosCorteSeguro.add(bottomPx);
        });

        const canvasShot = await html2canvas(canvasDoc, {
          scale: renderScale,
          useCORS: true
        });

        puntosCorteSeguro.add(canvasShot.height);
        const cortesOrdenados = Array.from(puntosCorteSeguro).sort((a, b) => a - b);

        const pdf = new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: "a4"
        });

        const marginX = 8;
        const marginY = 8;
        const pageW = pdf.internal.pageSize.getWidth() - marginX * 2;
        const pageH = pdf.internal.pageSize.getHeight() - marginY * 2;
        const pxPorMm = canvasShot.width / pageW;
        const maxAlturaPaginaPx = Math.floor(pageH * pxPorMm);

        let cursorY = 0;
        let numPagina = 0;

        while (cursorY < canvasShot.height - 2) {
          const limiteMaxY = cursorY + maxAlturaPaginaPx;
          let corteY = canvasShot.height;

          if (limiteMaxY < canvasShot.height) {
            const candidatos = cortesOrdenados.filter(
              (y) => y > cursorY + 40 && y <= limiteMaxY
            );
            corteY = candidatos.length > 0 ? candidatos[candidatos.length - 1] : limiteMaxY;
          }

          const sliceHeightPx = Math.max(1, corteY - cursorY);
          const sliceCanvas = document.createElement("canvas");
          sliceCanvas.width = canvasShot.width;
          sliceCanvas.height = sliceHeightPx;

          const sliceCtx = sliceCanvas.getContext("2d");
          sliceCtx.fillStyle = "#FFFFFF";
          sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          sliceCtx.drawImage(
            canvasShot,
            0,
            cursorY,
            canvasShot.width,
            sliceHeightPx,
            0,
            0,
            canvasShot.width,
            sliceHeightPx
          );

          if (numPagina > 0) {
            pdf.addPage();
          }
          if (paginaGlobalImpresion > 0) {
            pdfImpresionUnificado.addPage();
          }

          const sliceHeightMm = sliceHeightPx / pxPorMm;
          const imgData = sliceCanvas.toDataURL("image/jpeg", 0.95);

          pdf.addImage(imgData, "JPEG", marginX, marginY, pageW, sliceHeightMm);
          renderizarCapaTextoSeleccionablePdf(
            pdf,
            lineasTextoVisual,
            cursorY,
            corteY,
            marginX,
            marginY,
            pxPorMm,
            renderScale
          );

          pdfImpresionUnificado.addImage(imgData, "JPEG", marginX, marginY, pageW, sliceHeightMm);
          renderizarCapaTextoSeleccionablePdf(
            pdfImpresionUnificado,
            lineasTextoVisual,
            cursorY,
            corteY,
            marginX,
            marginY,
            pxPorMm,
            renderScale
          );

          cursorY = corteY;
          numPagina++;
          paginaGlobalImpresion++;
        }

        const filasHoja = hojaRegistros.filter(
          (r) =>
            String(r.col_e_embarque || "")
              .trim()
              .replace(/\//g, "-")
              .slice(0, 31) === nombreHoja
        );

        const tipoP = String(filasHoja[0]?.col_p_tipo_medico || "")
          .trim()
          .toUpperCase();
        const carpetaTipoPdf = tipoP === "MEDICO SIN RS" ? "MEDICO SIN RS" : "NO MEDICO";

        const nroReporteLimpio = String(filasHoja[0]?.col_q_nro_reporte || nombreHoja)
          .trim()
          .replace(/\//g, "_")
          .replace(/[\\:*?"<>|]/g, "_");
        const nombrePdf = `Reporte de discrepancia Nivel 2 Andina_Acondicionado Labeling - ${nroReporteLimpio}.pdf`;

        const pdfArrayBuffer = pdf.output("arraybuffer");

        if (carpetaTipoPdf === "MEDICO SIN RS") {
          totalMedicoSinRsPdf++;
        } else {
          totalNoMedicoPdf++;
        }

        if (dirMes) {
          if (!dirsClasificacionPdf[carpetaTipoPdf]) {
            dirsClasificacionPdf[carpetaTipoPdf] = await dirMes.getDirectoryHandle(
              carpetaTipoPdf,
              { create: true }
            );
          }

          const fileHandle1 = await dirsClasificacionPdf[carpetaTipoPdf].getFileHandle(
            nombrePdf,
            { create: true }
          );
          const writable1 = await fileHandle1.createWritable();
          await writable1.write(pdfArrayBuffer);
          await writable1.close();
        } else {
          zipFallback.file(
            `${ANIO_DESTINO_PDF_LABELING}/${nombreCarpetaMes}/${carpetaTipoPdf}/${nombrePdf}`,
            pdfArrayBuffer
          );
        }

        if (dirMesSharepoint) {
          if (!dirsClasificacionPdfSp[carpetaTipoPdf]) {
            dirsClasificacionPdfSp[carpetaTipoPdf] = await dirMesSharepoint.getDirectoryHandle(
              carpetaTipoPdf,
              { create: true }
            );
          }

          const fileHandle2 = await dirsClasificacionPdfSp[carpetaTipoPdf].getFileHandle(
            nombrePdf,
            { create: true }
          );
          const writable2 = await fileHandle2.createWritable();
          await writable2.write(pdfArrayBuffer);
          await writable2.close();
        }
      }
      canvasDoc.classList.remove("is-export-mode");
      await activarPestana(pestanaPrevia);

if (!dirMes && zipFallback) {
        const zipBlob = await zipFallback.generateAsync({ type: "blob" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(zipBlob);
        link.download = `Reportes_PDF_${ANIO_DESTINO_PDF_LABELING}_${nombreCarpetaMes.replace(/\s+/g, "_")}.zip`;
        link.click();
      }

      if (modalEstadoProceso) modalEstadoProceso.style.display = "none";

      const cantidadPdfs = hojasGeneradas.length;
      const resumenCarpetas = [];
      if (totalNoMedicoPdf > 0) resumenCarpetas.push(`• NO MEDICO: ${totalNoMedicoPdf} PDF(s)`);
      if (totalMedicoSinRsPdf > 0) resumenCarpetas.push(`• MEDICO SIN RS: ${totalMedicoSinRsPdf} PDF(s)`);

      const deseaImprimir = await mostrarConfirmacionConLogo(
        "PDFs Guardados en Ambos Destinos",
        `Carpeta Acceso Directo: ${ANIO_DESTINO_PDF_LABELING}\\${nombreCarpetaMes}\nCarpeta SharePoint 0.0 Gestión: ${nombreCarpetaMes}\nTotal generados: ${cantidadPdfs} PDF(s)\n${resumenCarpetas.join("\n")}\n\n¿DESEA IMPRIMIR LOS ${cantidadPdfs} PDFs?`,
        "Sí"
      );

      if (deseaImprimir) {
        const blobParaImprimir = pdfImpresionUnificado.output("blob");
        imprimirPdfUnificadoEnPredeterminada(blobParaImprimir);
      } else {
        mostrarCompletado(
          "Proceso Finalizado",
          `Se guardaron ${cantidadPdfs} PDF(s) seleccionables en Acceso Directo ("${ANIO_DESTINO_PDF_LABELING}\\${nombreCarpetaMes}") y SharePoint 0.0 Gestión ("${nombreCarpetaMes}").`
        );
      }
    } catch (err) {
      canvasDoc.classList.remove("is-export-mode");
      if (err && err.name === "NotFoundError") {
        await guardarHandleCarpetaPdfPorClave("carpeta_pdf_labeling_2027", null);
        await guardarHandleCarpetaPdfPorClave("carpeta_pdf_sharepoint_gestion_anio", null);
      }
      mostrarErrorEstado("Error al guardar o imprimir PDFs", err.message);
    }
  });

  // =========================================================================
  // 9. RESETEO Y LIMPIEZA DE REGISTROS Y REPORTES (CONSERVANDO BD DE FOTOS)
  // =========================================================================
  btnResetearProceso.addEventListener("click", async () => {
    const ok = await mostrarConfirmacionConLogo(
      "Resetear y Limpiar",
      "¿Desea RESETEAR los registros y hojas de reporte generadas?\n\nNota: Las fotos de 'Captura de Imágenes' NO se eliminarán (para limpiarlas use el botón 'Borrar Todo' dentro de Captura de Imágenes).",
      "Resetear"
    );
    if (!ok) return;

    try {
      mostrarCargando(
        "Cargando...",
        "Reseteando registros y hojas generadas (conservando BD de fotos)..."
      );
      const res = await window.apiPost("resetProcesoYStorageLabeling", {
        conservarFotosCaptura: true
      });
      if (!res.ok) throw new Error(res.message);

      fotosHojaActual = [];
      await cargarEstadoDesdeSupabase();
      await activarPestana("Registros");
      mostrarCompletado(
        "Proceso Reseteado",
        "Se limpiaron los registros y las hojas generadas correctamente. La BD de fotos se mantiene intacta."
      );
    } catch (err) {
      mostrarErrorEstado("Error al resetear", err.message);
    }
  });
  // =========================================================================
  // 10. RENDERIZADO DE REGISTROS, PLANTILLA (CON ITEM + SKU) Y FOTOS
  // =========================================================================
  function obtenerNombresHojasGeneradas() {
    const tienePlantillas = hojaRegistros.some((r) => r.plantilla_generada);
    if (!tienePlantillas) return [];
    const nombres = [];
    hojaRegistros.forEach((r) => {
      const clave = String(r.col_e_embarque || "").trim();
      if (!clave) return;
      const limpio = clave.replace(/\//g, "-").slice(0, 31);
      if (!nombres.includes(limpio)) nombres.push(limpio);
    });
    return nombres;
  }

  async function cargarFotosDeHoja(hojaNombre) {
    const res = await window.apiPost("listLabelingFotos", {
      hoja_nombre: hojaNombre
    });
    fotosHojaActual = res.ok ? res.fotos || [] : [];
  }

  async function cargarEstadoDesdeSupabase() {
    const res = await window.apiPost("getMacroLabelingState");
    if (!res.ok) return;

    hojaRegistros = res.registros || [];
    hojaDB = res.dbRows || [];

    renderizarHojaRegistros();
    renderizarHojaDB();
    renderizarHojasMaestras();
    renderizarPestanasPlantillas();
    actualizarVisibilidadHojasBase();

    estadoProceso.textContent =
      hojaRegistros.length === 0
        ? "Sin registros"
        : `✅ ${hojaRegistros.length} filas`;
  }

  function renderizarHojaRegistros() {
    if (hojaRegistros.length === 0) {
      tbodyRegistros.innerHTML = `<tr><td colspan="18" class="m3m-empty">Sin datos importados.</td></tr>`;
      return;
    }
    tbodyRegistros.innerHTML = "";
    const setPrio = getSetPriorizados();
    hojaRegistros.forEach((r) => {
      const tr = document.createElement("tr");
      const esPrio = setPrio.has(String(r.col_g_sku || "").trim().toUpperCase());
      tr.innerHTML = `
        <td><b>${r.fila_excel}</b></td>
        <td>${r.col_a_nro}</td>
        <td>${r.col_b_area}</td>
        <td>${r.col_c_fecha}</td>
        <td>${r.col_d_traspaso}</td>
        <td><b>${r.col_e_embarque}</b></td>
        <td class="m3m-lote-cell">${r.col_f_lote}</td>
        <td class="${esPrio ? "m3m-sku-prio" : ""}">${r.col_g_sku}</td>
        <td>${r.col_h_descripcion}</td>
        <td>${r.col_i_um}</td>
        <td>${r.col_j_stock}</td>
        <td>${r.col_k_vencimiento}</td>
        <td><b>${r.col_l_cod_discrepancia}</b></td>
        <td>${r.col_m_desc_problema}</td>
        <td></td>
        <td></td>
        <td>
          <select class="m3m-select-tipo" data-id="${r.id}">
            <option value="NO MEDICO" ${
              r.col_p_tipo_medico === "NO MEDICO" ? "selected" : ""
            }>NO MEDICO</option>
            <option value="MEDICO SIN RS" ${
              r.col_p_tipo_medico === "MEDICO SIN RS" ? "selected" : ""
            }>MEDICO SIN RS</option>
          </select>
        </td>
        <td><b>${r.col_q_nro_reporte || ""}</b></td>
      `;
      tr.querySelector(".m3m-select-tipo").addEventListener("change", (e) => {
        r.col_p_tipo_medico = e.target.value;
      });
      tbodyRegistros.appendChild(tr);
    });
  }

  function renderizarPestanasPlantillas() {
    dynamicTabsContainer.innerHTML = "";
    const nombresHojas = obtenerNombresHojasGeneradas();
    nombresHojas.forEach((nombreLimpio) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "m3m-tab m3m-tab-celeste" +
        (pestanaActiva === nombreLimpio ? " active" : "");
      btn.dataset.target = nombreLimpio;
      btn.textContent = nombreLimpio;
      btn.addEventListener("click", () => activarPestana(nombreLimpio));
      dynamicTabsContainer.appendChild(btn);
    });
  }

  function renderizarVistaPlantilla(nombreHoja) {
    const celdaB7 = document.getElementById("tplCeldaB7");
    const celdaL7 = document.getElementById("tplCeldaL7");
    const celdaL8 = document.getElementById("tplCeldaL8");
    const tplBody = document.getElementById("tplTablaBody");
    const lblNombre = document.getElementById("tplNombreHojaActual");
    const fotosGrid = document.getElementById("tplFotosGrid");
    const setPrio = getSetPriorizados();

    if (!nombreHoja) {
      celdaB7.textContent = "";
      celdaL7.textContent = "";
      celdaL8.textContent = fechaHoyDDMMYYYY();
      lblNombre.textContent = "Plantilla Discrepancia (Base)";
      tplBody.innerHTML = `<tr><td colspan="12" style="padding:14px; color:#64748b;">Plantilla base 3M</td></tr>`;
      fotosGrid.innerHTML = "";
      return;
    }

    lblNombre.textContent = nombreHoja;
    const filas = hojaRegistros.filter(
      (r) =>
        String(r.col_e_embarque || "")
          .trim()
          .replace(/\//g, "-")
          .slice(0, 31) === nombreHoja
    );
    if (filas.length === 0) return;

    celdaL7.textContent = filas[0].col_q_nro_reporte || "";
    celdaL8.textContent = fechaHoyDDMMYYYY();
    celdaB7.textContent = filas[0].col_p_tipo_medico || "";

tplBody.innerHTML = "";
    filas.forEach((reg, idx) => {
      const itemNro = idx + 1;
      const esPrio = setPrio.has(String(reg.col_g_sku || "").trim().toUpperCase());
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="m3m-item-cell">${itemNro}</td>
        <td>${reg.col_e_embarque}</td>
        <td class="m3m-sku-cell ${esPrio ? "m3m-sku-prio" : ""}">${reg.col_g_sku}</td>
        <td>${reg.col_h_descripcion}</td>
        <td>${reg.col_i_um}</td>
        <td>${reg.col_j_stock}</td>
        <td class="m3m-lote-cell">${reg.col_f_lote}</td>
        <td>${reg.col_k_vencimiento}</td>
        <td>${reg.col_d_traspaso}</td>
        <td>${reg.col_l_cod_discrepancia}</td>
        <td colspan="2">${reg.col_m_desc_problema}</td>
      `;

      tplBody.appendChild(tr);
    });

    fotosGrid.innerHTML = "";
    fotosHojaActual.forEach((fObj) => {
      const card = document.createElement("div");
      card.className = "m3m-photo-card";
      card.innerHTML = `
        <div class="m3m-photo-item-banner">
          <span>ITEM #${fObj.item_nro}</span>
          <span>SKU: ${fObj.sku}</span>
        </div>
        <div class="m3m-photo-img-wrap">
          <img src="${fObj.foto_url}" alt="ITEM ${fObj.item_nro} - ${fObj.sku}">
        </div>
        <div class="m3m-photo-actions">
          <button type="button" class="m3m-btn-edit-photo">🏹 Editar</button>
          <button type="button" class="m3m-btn-del-photo">✕</button>
        </div>
      `;

      card
        .querySelector(".m3m-btn-edit-photo")
        .addEventListener("click", () => abrirEditorFlecha(fObj));

      card
        .querySelector(".m3m-btn-del-photo")
        .addEventListener("click", async () => {
          const confirmado = await mostrarConfirmacionConLogo(
            "Eliminar Fotografía",
            `¿Desea eliminar la foto del ITEM #${fObj.item_nro} (SKU ${fObj.sku})?`,
            "Eliminar"
          );
          if (!confirmado) return;

          try {
            mostrarCargando("Cargando...", "Eliminando fotografía...");
            await window.apiPost("deleteLabelingFoto", { id: fObj.id });
            await cargarFotosDeHoja(nombreHoja);
            renderizarVistaPlantilla(nombreHoja);
            mostrarCompletado(
              "Foto Eliminada",
              `Se eliminó la fotografía del ITEM #${fObj.item_nro}.`
            );
          } catch (err) {
            mostrarErrorEstado("Error al eliminar foto", err.message);
          }
        });

      fotosGrid.appendChild(card);
    });
  }

  function renderizarHojaDB() {
    const tbodyDB = document.getElementById("tbodyDB");
    const colB = hojaDB.filter((x) => x.tipo_columna === "B");
    const colC = hojaDB.filter((x) => x.tipo_columna === "C");
    const maxLen = Math.max(colB.length, colC.length, 1);

    tbodyDB.innerHTML = "";
    for (let i = 0; i < maxLen; i++) {
      const itemB = colB[i];
      const itemC = colC[i];
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td></td>
        <td class="${itemB?.reemplazado_1111 ? "m3m-db-replaced" : ""}">${
        itemB ? itemB.valor_reporte : ""
      }</td>
        <td>${itemC ? itemC.valor_reporte : ""}</td>
      `;
      tbodyDB.appendChild(tr);
    }
  }

function renderizarHojasMaestras() {
    const countMed = document.getElementById("countMedicos");
    if (countMed) countMed.textContent = listaMedicosSinRsRows.length;

    const countPrio = document.getElementById("countPriorizados");
    if (countPrio) countPrio.textContent = listaPriorizados.length;

    const tbodyMed = document.getElementById("tbodyMedicos");
    if (tbodyMed) {
      tbodyMed.innerHTML = listaMedicosSinRsRows.length
        ? listaMedicosSinRsRows
            .map(
              (m) =>
                `<tr><td><b>${m.sku}</b></td><td>${m.descripcion}</td><td>${m.um}</td></tr>`
            )
            .join("")
        : `<tr><td colspan="3" class="m3m-empty">Tabla vacía en Supabase. Use "⬆️ Cargar BD.xlsx a Supabase".</td></tr>`;
    }

    const tbodyPrio = document.getElementById("tbodyPriorizados");
    if (tbodyPrio) {
      tbodyPrio.innerHTML = listaPriorizados.length
        ? listaPriorizados
            .map(
              (p) =>
                `<tr><td><b>${p.id_3m}</b></td><td>${p.description}</td><td>${p.pmunit}</td><td>${p.observacion}</td></tr>`
            )
            .join("")
        : `<tr><td colspan="4" class="m3m-empty">Tabla vacía en Supabase. Use "⬆️ Cargar BD.xlsx a Supabase".</td></tr>`;
    }
  }

  // CARGADOR DIRECTO DE BD.xlsx (PRIORIZADOS + MEDICOS SIN RS + DB) HACIA SUPABASE
  const inputCargarBDMaestros = document.getElementById("inputCargarBDMaestros");
  if (inputCargarBDMaestros) {
    inputCargarBDMaestros.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      inputCargarBDMaestros.value = "";
      if (!file) return;

      const limpiarTxt = (v) => String(v ?? "").replace(/\u00A0/g, " ").trim();

      try {
        mostrarCargando("Leyendo BD.xlsx...", "Extrayendo PRIORIZADOS, MEDICOS SIN RS y DB...");
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array", cellText: true, cellDates: false });

        // 1. Hoja PRIORIZADOS (deduplicando por ID_3M)
        const priorizados = [];
        const vistosPrio = new Set();
        if (wb.Sheets["PRIORIZADOS"]) {
          const rowsP = XLSX.utils.sheet_to_json(wb.Sheets["PRIORIZADOS"], { header: 1, raw: false, defval: "" });
          for (let i = 1; i < rowsP.length; i++) {
            const id3m = limpiarTxt(rowsP[i][0]).toUpperCase();
            if (!id3m || vistosPrio.has(id3m)) continue;
            vistosPrio.add(id3m);
            priorizados.push({
              id_3m: id3m,
              description: limpiarTxt(rowsP[i][1]),
              pmunit: limpiarTxt(rowsP[i][2]),
              observacion: limpiarTxt(rowsP[i][3])
            });
          }
        }

        // 2. Hoja MEDICOS SIN RS (deduplicando HB00483229 repetido en filas 11 y 23)
        const medicosSinRs = [];
        const vistosMed = new Set();
        if (wb.Sheets["MEDICOS SIN RS"]) {
          const rowsM = XLSX.utils.sheet_to_json(wb.Sheets["MEDICOS SIN RS"], { header: 1, raw: false, defval: "" });
          for (let i = 1; i < rowsM.length; i++) {
            const sku = limpiarTxt(rowsM[i][0]).toUpperCase();
            if (!sku || vistosMed.has(sku)) continue;
            vistosMed.add(sku);
            medicosSinRs.push({
              sku,
              descripcion: limpiarTxt(rowsM[i][1]),
              um: limpiarTxt(rowsM[i][2])
            });
          }
        }

        // 3. Hoja DB (Col B: NO MEDICO y Col C: MEDICO SIN RS)
        const dbRows = [];
        if (wb.Sheets["DB"]) {
          const rowsD = XLSX.utils.sheet_to_json(wb.Sheets["DB"], { header: 1, raw: false, defval: "" });
          for (let i = 1; i < rowsD.length; i++) {
            const valB = limpiarTxt(rowsD[i][1]);
            const valC = limpiarTxt(rowsD[i][2]);
            if (valB) {
              dbRows.push({
                tipo_columna: "B",
                correlativo: parseInt(valB.slice(0, 4), 10) || 0,
                valor_reporte: valB,
                reemplazado_1111: valB.toUpperCase().includes("COSTO 1111")
              });
            }
            if (valC) {
              dbRows.push({
                tipo_columna: "C",
                correlativo: parseInt(valC.slice(0, 4), 10) || 0,
                valor_reporte: valC,
                reemplazado_1111: valC.toUpperCase().includes("COSTO 1111")
              });
            }
          }
        }

        if (priorizados.length === 0 && medicosSinRs.length === 0) {
          return mostrarErrorEstado(
            "Hojas no encontradas",
            "El archivo debe contener las hojas 'PRIORIZADOS' y/o 'MEDICOS SIN RS'."
          );
        }

        let incluirDB = false;
        if (dbRows.length > 0) {
          incluirDB = await mostrarConfirmacionConLogo(
            "¿Sincronizar también la hoja DB?",
            `Se encontraron ${priorizados.length} PRIORIZADOS, ${medicosSinRs.length} MEDICOS SIN RS y ${dbRows.length} correlativos en DB.\n¿Deseas reemplazar también la tabla DB en Supabase para continuar desde el último correlativo real?`,
            "Sí, subir todo"
          );
        }

        mostrarCargando("Subiendo a Supabase...", "Guardando tablas maestras en la base de datos...");
        const res = await window.apiPost("sincronizarMaestrosBD", {
          priorizados,
          medicosSinRs,
          dbRows,
          incluirDB
        });
        if (!res.ok) throw new Error(res.message);

        await cargarMaestrosDesdeSupabase();
        await cargarEstadoDesdeSupabase();

        // Si estaba en una hoja generada, refrescar para ver los SKUs priorizados en amarillo
        const hojas = obtenerNombresHojasGeneradas();
        if (hojas.includes(pestanaActiva)) {
          renderizarVistaPlantilla(pestanaActiva);
        }

        mostrarCompletado(
          "Maestros Cargados en Supabase",
          `PRIORIZADOS: ${res.priorizados} filas\nMEDICOS SIN RS: ${res.medicosSinRs} SKUs únicos` +
            (incluirDB ? `\nDB Correlativos: ${res.dbRows} registros` : "")
        );
      } catch (err) {
        mostrarErrorEstado("Error cargando BD.xlsx", err.message);
      }
    });
  }

// =========================================================================
  // 11. MÓDULO PREVIO: CAPTURA DE IMÁGENES (INTERFAZ VERDE -> discrepancias_labeling)
  // =========================================================================
  let registrosCaptura = [];
  let capturaSeleccionada = null;
  let fotosModalCaptura = []; // [{ url, path, blob, sizeKb, isNew }]

  const dlTablaBody = document.getElementById("dlTablaBody");
  const dlContadorRegistros = document.getElementById("dlContadorRegistros");
  const dlInputBuscar = document.getElementById("dlInputBuscar");
  const detTituloFecha = document.getElementById("detTituloFecha");
  const detImagenPrincipal = document.getElementById("detImagenPrincipal");
  const detSinFoto = document.getElementById("detSinFoto");
  const detMiniaturas = document.getElementById("detMiniaturas");
  const detFechaHora = document.getElementById("detFechaHora");
  const detSku = document.getElementById("detSku");
  const detBodega = document.getElementById("detBodega");
  const detUsuario = document.getElementById("detUsuario");
  const btnEditarActualCap = document.getElementById("btnEditarActualCap");
  const btnEliminarFilaCap = document.getElementById("btnEliminarFilaCap");
  const btnBorrarTodoCap = document.getElementById("btnBorrarTodoCap");

  const dlModalForm = document.getElementById("dlModalForm");
  const dlModalTitulo = document.getElementById("dlModalTitulo");
  const formCapturaPrevia = document.getElementById("formCapturaPrevia");
  const dlInputIdRegistro = document.getElementById("dlInputIdRegistro");
  const dlInputFechaHora = document.getElementById("dlInputFechaHora");
  const dlInputSku = document.getElementById("dlInputSku");
  const dlInputBodega = document.getElementById("dlInputBodega");
  const dlInputCamaraNativa = document.getElementById("dlInputCamaraNativa");
  const dlInputGaleriaMultiple = document.getElementById("dlInputGaleriaMultiple");
  const dlPreviewFotosContainer = document.getElementById("dlPreviewFotosContainer");

  function obtenerFechaHoraActualCap() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, "0");
    const mi = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    return `${dd}/${mm}/${yyyy} ${hh}:${mi}:${ss}`;
  }

  if (btnAbrirCapturaFotos) {
    btnAbrirCapturaFotos.addEventListener("click", () => activarPestana("CapturaFotos"));
  }

  document.getElementById("btnVolverDeCaptura").addEventListener("click", () => {
    const hojas = obtenerNombresHojasGeneradas();
    activarPestana(hojas.length > 0 ? hojas[0] : "Registros");
  });

  async function cargarRegistrosCapturaPrevia() {
    const res = await window.apiPost("listDiscrepancias");
    if (!res.ok) {
      dlTablaBody.innerHTML = `<tr><td colspan="6" class="dl-empty-msg">Error: ${res.message}</td></tr>`;
      return;
    }
    registrosCaptura = res.rows || [];
    dlContadorRegistros.textContent = `${registrosCaptura.length} registro${
      registrosCaptura.length === 1 ? "" : "s"
    } capturado${registrosCaptura.length === 1 ? "" : "s"}`;

    renderizarTablaCaptura();
    if (registrosCaptura.length > 0) {
      seleccionarCaptura(registrosCaptura[0]);
    } else {
      limpiarDetalleCaptura();
    }
  }

  function renderizarTablaCaptura() {
    const filtro = (dlInputBuscar.value || "").trim().toLowerCase();
    const filtrados = registrosCaptura.filter(
      (r) =>
        String(r.sku || "").toLowerCase().includes(filtro) ||
        String(r.bodega || "").toLowerCase().includes(filtro) ||
        String(r.fecha_hora || "").toLowerCase().includes(filtro)
    );

    if (filtrados.length === 0) {
      dlTablaBody.innerHTML = `<tr><td colspan="6" class="dl-empty-msg">Sin capturas registradas. Pulse "+ Añadir" para tomar fotos.</td></tr>`;
      return;
    }

    dlTablaBody.innerHTML = "";
    filtrados.forEach((item) => {
      const fotos = Array.isArray(item.fotos) ? item.fotos : [];
      const img1 = fotos[0] ? `<img src="${fotos[0].url}" class="dl-thumb-cell" alt="Img1">` : "—";
      const img2 = fotos[1] ? `<img src="${fotos[1].url}" class="dl-thumb-cell" alt="Img2">` : "—";
      const extra = fotos.length > 2 ? `<span class="dl-badge-more">+${fotos.length - 2}</span>` : "";

      const tr = document.createElement("tr");
      if (capturaSeleccionada && capturaSeleccionada.id_registro === item.id_registro) {
        tr.classList.add("is-selected");
      }
      tr.innerHTML = `
        <td>${item.fecha_hora}</td>
        <td><strong>${item.sku}</strong></td>
        <td><strong>${item.bodega}</strong></td>
        <td>${img1}</td>
        <td>${img2}</td>
        <td>${extra}</td>
      `;
      tr.addEventListener("click", () => seleccionarCaptura(item));
      dlTablaBody.appendChild(tr);
    });
  }

  function seleccionarCaptura(item) {
    capturaSeleccionada = item;
    renderizarTablaCaptura();

    detTituloFecha.textContent = item.fecha_hora;
    detFechaHora.textContent = item.fecha_hora;
    detSku.textContent = item.sku;
    detBodega.textContent = item.bodega;
    detUsuario.textContent = item.nombre_usuario || "Usuario";
    btnEditarActualCap.disabled = false;
    btnEliminarFilaCap.disabled = false;

    const fotos = Array.isArray(item.fotos) ? item.fotos : [];
    detMiniaturas.innerHTML = "";

    if (fotos.length === 0) {
      detImagenPrincipal.style.display = "none";
      detSinFoto.style.display = "block";
      detSinFoto.textContent = "Este registro no tiene fotografías.";
      return;
    }

    detSinFoto.style.display = "none";
    detImagenPrincipal.style.display = "block";
    detImagenPrincipal.src = fotos[0].url;

    fotos.forEach((f, idx) => {
      const thumb = document.createElement("img");
      thumb.src = f.url;
      if (idx === 0) thumb.classList.add("active");
      thumb.addEventListener("click", () => {
        detImagenPrincipal.src = f.url;
        detMiniaturas.querySelectorAll("img").forEach((el) => el.classList.remove("active"));
        thumb.classList.add("active");
      });
      detMiniaturas.appendChild(thumb);
    });
  }

  function limpiarDetalleCaptura() {
    capturaSeleccionada = null;
    detTituloFecha.textContent = "Seleccione un registro";
    detFechaHora.textContent = "—";
    detSku.textContent = "—";
    detBodega.textContent = "—";
    detUsuario.textContent = "—";
    detImagenPrincipal.style.display = "none";
    detSinFoto.style.display = "block";
    detSinFoto.textContent = "Seleccione una fila para ver sus fotos";
    detMiniaturas.innerHTML = "";
    btnEditarActualCap.disabled = true;
    btnEliminarFilaCap.disabled = true;
  }

  dlInputBuscar.addEventListener("input", renderizarTablaCaptura);

  function renderizarPreviewsDlModal() {
    dlPreviewFotosContainer.innerHTML = "";
    fotosModalCaptura.forEach((foto, idx) => {
      const card = document.createElement("div");
      card.className = "dl-preview-card";
      card.innerHTML = `
        <img src="${foto.url}" alt="Foto ${idx + 1}">
        <button type="button" class="dl-preview-remove">✕</button>
        <span class="dl-preview-size">${foto.sizeKb ? foto.sizeKb + " KB" : "Guardada"}</span>
      `;
      card.querySelector(".dl-preview-remove").addEventListener("click", () => {
        fotosModalCaptura.splice(idx, 1);
        renderizarPreviewsDlModal();
      });
      dlPreviewFotosContainer.appendChild(card);
    });
  }

  async function agregarArchivosModalCaptura(fileList) {
    if (!fileList || fileList.length === 0) return;
    for (const file of Array.from(fileList)) {
      try {
        const { blob } = await comprimirImagenEnKb(file, 900, 0.72);
        fotosModalCaptura.push({
          url: URL.createObjectURL(blob),
          path: null,
          blob,
          sizeKb: Math.round(blob.size / 1024),
          isNew: true
        });
      } catch (err) {
        mostrarErrorEstado("Error de imagen", err.message);
      }
    }
    renderizarPreviewsDlModal();
  }

  dlInputCamaraNativa.addEventListener("change", async (e) => {
    await agregarArchivosModalCaptura(e.target.files);
    dlInputCamaraNativa.value = "";
  });

  dlInputGaleriaMultiple.addEventListener("change", async (e) => {
    await agregarArchivosModalCaptura(e.target.files);
    dlInputGaleriaMultiple.value = "";
  });

  document.getElementById("btnNuevoRegistroCaptura").addEventListener("click", () => {
    dlModalTitulo.textContent = "Añadir Registro de Fotos";
    dlInputIdRegistro.value = "";
    dlInputFechaHora.value = obtenerFechaHoraActualCap();
    dlInputSku.value = "";
    dlInputBodega.value = "";
    fotosModalCaptura = [];
    renderizarPreviewsDlModal();
    dlModalForm.style.display = "flex";
    dlInputSku.focus();
  });

  btnEditarActualCap.addEventListener("click", () => {
    if (!capturaSeleccionada) return;
    dlModalTitulo.textContent = `Editar Captura (${capturaSeleccionada.sku})`;
    dlInputIdRegistro.value = capturaSeleccionada.id_registro;
    dlInputFechaHora.value = capturaSeleccionada.fecha_hora;
    dlInputSku.value = capturaSeleccionada.sku;
    dlInputBodega.value = capturaSeleccionada.bodega;
    fotosModalCaptura = (capturaSeleccionada.fotos || []).map((f) => ({
      url: f.url,
      path: f.path,
      isNew: false
    }));
    renderizarPreviewsDlModal();
    dlModalForm.style.display = "flex";
  });

  document.getElementById("btnCerrarDlModal").addEventListener("click", () => {
    dlModalForm.style.display = "none";
  });
  document.getElementById("btnCancelarDlModal").addEventListener("click", () => {
    dlModalForm.style.display = "none";
  });

  formCapturaPrevia.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (fotosModalCaptura.length === 0) {
      return mostrarErrorEstado("Falta fotografía", "Debe tomar o adjuntar al menos 1 fotografía.");
    }

    try {
      dlModalForm.style.display = "none";
      mostrarCargando("Cargando...", "Subiendo fotografías comprimidas a Supabase...");

      const db = window.getSupabaseClient();
      const skuLimpio = dlInputSku.value.trim().replace(/[^a-zA-Z0-9_-]/g, "");
      const fotosFinales = [];

      for (let i = 0; i < fotosModalCaptura.length; i++) {
        const f = fotosModalCaptura[i];
        if (!f.isNew) {
          fotosFinales.push({ url: f.url, path: f.path });
          continue;
        }
        const fileName = `${Date.now()}_${skuLimpio}_Img${i + 1}.jpg`;
        const { error: upErr } = await db.storage
          .from("fotos-labeling")
          .upload(fileName, f.blob, { contentType: "image/jpeg", upsert: true });
        if (upErr) throw new Error("Error subiendo a Storage: " + upErr.message);

        const { data: pub } = db.storage.from("fotos-labeling").getPublicUrl(fileName);
        fotosFinales.push({ path: fileName, url: pub.publicUrl });
      }

      const res = await window.apiPost("saveDiscrepancia", {
        id_registro: dlInputIdRegistro.value || null,
        fecha_hora: dlInputFechaHora.value,
        sku: dlInputSku.value.trim().toUpperCase(),
        bodega: dlInputBodega.value.trim().toUpperCase(),
        fotos: fotosFinales
      });
      if (!res.ok) throw new Error(res.message);

      await cargarRegistrosCapturaPrevia();
      mostrarCompletado(
        "Captura Guardada",
        `Se guardó el Código ${dlInputSku.value.trim().toUpperCase()} / Bodega ${dlInputBodega.value.trim().toUpperCase()} con ${fotosFinales.length} foto(s).`
      );
    } catch (err) {
      mostrarErrorEstado("Error al guardar captura", err.message);
    }
  });

  btnEliminarFilaCap.addEventListener("click", async () => {
    if (!capturaSeleccionada) return;
    const ok = await mostrarConfirmacionConLogo(
      "Eliminar Captura",
      `¿Eliminar el registro Código ${capturaSeleccionada.sku} (Bodega ${capturaSeleccionada.bodega}) y sus fotos del Storage?`,
      "Eliminar"
    );
    if (!ok) return;

    try {
      mostrarCargando("Cargando...", "Eliminando registro y fotos del Storage...");
      const res = await window.apiPost("deleteDiscrepanciaRow", {
        id_registro: capturaSeleccionada.id_registro
      });
      if (!res.ok) throw new Error(res.message);
      await cargarRegistrosCapturaPrevia();
      mostrarCompletado("Registro Eliminado", "Se eliminó el registro y sus fotografías.");
    } catch (err) {
      mostrarErrorEstado("Error al eliminar", err.message);
    }
  });

  btnBorrarTodoCap.addEventListener("click", async () => {
    if (registrosCaptura.length === 0) {
      return mostrarErrorEstado("Sin registros", "No hay capturas para borrar.");
    }
    const ok = await mostrarConfirmacionConLogo(
      "Borrar Todas las Capturas",
      `¿Borrar todos los ${registrosCaptura.length} registros de Captura de Imágenes y liberar el Storage?`,
      "Borrar Todo"
    );
    if (!ok) return;

    try {
      mostrarCargando("Cargando...", "Limpiando tabla y bucket de capturas...");
      const res = await window.apiPost("clearAllDiscrepancias");
      if (!res.ok) throw new Error(res.message);
      await cargarRegistrosCapturaPrevia();
      mostrarCompletado(
        "Limpieza Completada",
        `Se eliminaron todos los registros y ${res.deletedImages} foto(s) del Storage.`
      );
    } catch (err) {
      mostrarErrorEstado("Error al borrar todo", err.message);
    }
  });

  // =========================================================================
  // 12. BOTÓN: CONSOLIDADO FINAL (HOJA x HOJA, SKU x SKU -> ITEM #1, #2...)
  // =========================================================================
  if (btnConsolidadoFinal) {
    btnConsolidadoFinal.addEventListener("click", async () => {
      const hojasGeneradas = obtenerNombresHojasGeneradas();
      if (hojasGeneradas.length === 0) {
        return mostrarErrorEstado(
          "Faltan Hojas Generadas",
          "Primero ejecute los 3 botones (Importar, Generar Nro Reporte y Generar Reporte) para crear las hojas."
        );
      }

      try {
        mostrarCargando(
          "Consolidando Fotos...",
          "Buscando hoja por hoja y SKU por SKU en la BD de Captura de Imágenes (Bodega = Cód. Discrepancia + 4 últimos dígitos del SKU)..."
        );

        const resCap = await window.apiPost("listDiscrepancias");
        if (!resCap.ok) throw new Error(resCap.message);
        const bdCapturas = resCap.rows || [];

        if (bdCapturas.length === 0) {
          return mostrarErrorEstado(
            "Sin Fotos Capturadas",
            "No hay registros en 'Captura de Imágenes'. Registre primero las fotos antes de consolidar."
          );
        }

        const fotosParaConsolidar = [];
        let itemsConFoto = 0;
        let itemsSaltados = 0;

        // Recorrer hoja por hoja
        for (const nombreHoja of hojasGeneradas) {
          const filasHoja = hojaRegistros.filter(
            (r) =>
              String(r.col_e_embarque || "")
                .trim()
                .replace(/\//g, "-")
                .slice(0, 31) === nombreHoja
          );

          // Recorrer SKU por SKU siguiendo el correlativo ITEM #1, ITEM #2...
          filasHoja.forEach((reg, idx) => {
            const itemNro = idx + 1;
            const skuCompleto = String(reg.col_g_sku || "").trim();
            const ultimos4Sku = skuCompleto.slice(-4).toUpperCase();
            const bodegaCodDisc = String(reg.col_l_cod_discrepancia || "")
              .trim()
              .toUpperCase();

            // Buscar coincidencias exactas por Bodega (Codigo Discrepancia) y Código (4 últimos dígitos SKU)
            const coincidencias = bdCapturas.filter((cap) => {
              const capBodega = String(cap.bodega || "").trim().toUpperCase();
              const capSku = String(cap.sku || "").trim().toUpperCase();
              const coincideBodega = capBodega === bodegaCodDisc;
              const coincideCodigo =
                capSku === ultimos4Sku ||
                (capSku.length >= 4 && capSku.slice(-4) === ultimos4Sku);
              return coincideBodega && coincideCodigo;
            });

            if (coincidencias.length === 0) {
              // Si no hay foto para este ITEM, salta al siguiente manteniendo su correlativo
              itemsSaltados++;
              return;
            }

            let agregoEnEsteItem = false;
            coincidencias.forEach((cap) => {
              const listaFotos = Array.isArray(cap.fotos) ? cap.fotos : [];
              listaFotos.forEach((f) => {
                if (!f?.url) return;
                fotosParaConsolidar.push({
                  hoja_nombre: nombreHoja,
                  item_nro: itemNro,
                  sku: skuCompleto,
                  foto_path: `captura::${f.path || f.url}`,
                  foto_url: f.url
                });
                agregoEnEsteItem = true;
              });
            });

            if (agregoEnEsteItem) itemsConFoto++;
            else itemsSaltados++;
          });
        }

        const resCons = await window.apiPost("consolidarFotosLabeling", {
          registrosFotos: fotosParaConsolidar
        });
        if (!resCons.ok) throw new Error(resCons.message);

        // Mostrar la primera hoja generada con sus fotos consolidadas abajo
        const destino = hojasGeneradas.includes(pestanaActiva)
          ? pestanaActiva
          : hojasGeneradas[0];
        await activarPestana(destino);

mostrarCompletado(
          "Consolidado Final Completado",
          `Hojas revisadas: ${hojasGeneradas.length}\nÍtems con fotos asignadas: ${itemsConFoto}\nÍtems sin foto (saltados): ${itemsSaltados}\nTotal de imágenes colocadas: ${fotosParaConsolidar.length}`
        );
      } catch (err) {
        mostrarErrorEstado("Error en Consolidado Final", err.message);
      }
    });
  }

  // =========================================================================
  // 13. BOTÓN: CONSOLIDAR DATOS (APPEND SEGURO EN AMBOS CONSOLIDADOS 2027)
  // =========================================================================
  const RUTA_LOCAL_1 =
    "C:\\Users\\AH2NAZZ\\3M\\DC ANDEAN REGION - 01. ACONDICIONADO\\09. REPORTES DE DISCREPANCIA\\CONSOLIDADO DE REPORTES DE DISCREPANCIAS 2027_LABELING.xlsx";
  const RUTA_LOCAL_2 =
    "C:\\Users\\AGHTBZZ\\OneDrive - 3M\\IV. PERU\\04. VAS\\01. ACONDICIONADO\\09. REPORTES DE DISCREPANCIA\\CONSOLIDADO DE REPORTES DE DISCREPANCIAS 2027_LABELING.xlsx";
  const RUTA_LOCAL_NIVEL2_LABELING =
    "C:\\Users\\AH2NAZZ\\OneDrive - 3M\\Complaint Management Andean Region - 2026\\CONSOLIDADO DE REPORTES DE DISCREPANCIAS 2027_LABELING.xlsx";

  const NS_EXCEL = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const NS_XML = "http://www.w3.org/XML/1998/namespace";
  const NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

  function obtenerMesActualEspanol() {
    const meses = [
      "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
      "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"
    ];
    return meses[new Date().getMonth()];
  }

  function abrirDbHandleConsolidado() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("m3m_consolidado_handles", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("handles");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function guardarHandleConsolidadoPorClave(clave, handle) {
    const db = await abrirDbHandleConsolidado();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(handle, clave);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function obtenerHandleConsolidadoPorClave(clave) {
    try {
      const db = await abrirDbHandleConsolidado();
      return await new Promise((resolve) => {
        const tx = db.transaction("handles", "readonly");
        const req = tx.objectStore("handles").get(clave);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async function obtenerArchivoDestinoConsolidado() {
    if (!window.showOpenFilePicker) {
      throw new Error(
        "Tu navegador no soporta edición directa de archivos locales. Usa Chrome o Edge en PC."
      );
    }

    let fileHandle = await obtenerHandleConsolidadoPorClave("archivo_consolidado_labeling_2027");
    if (fileHandle) {
      try {
        let perm = await fileHandle.queryPermission({ mode: "readwrite" });
        if (perm !== "granted") {
          perm = await fileHandle.requestPermission({ mode: "readwrite" });
        }
        if (perm === "granted") {
          return fileHandle;
        }
      } catch {
        fileHandle = null;
      }
    }

    const confirmarSeleccion = await mostrarConfirmacionConLogo(
      "Vincular Consolidado 1/2 (Acondicionado - 2027)",
      `Seleccione el primer archivo existente:\nCONSOLIDADO DE REPORTES DE DISCREPANCIAS 2027_LABELING.xlsx\n\n• Ruta 1 (AH2NAZZ): ${RUTA_LOCAL_1}\n• Ruta 2 (AGHTBZZ): ${RUTA_LOCAL_2}\n\nEl primer registro iniciará en la fila 3 y luego continuará desde la última fila con datos.`,
      "Seleccionar Archivo 1"
    );

    if (!confirmarSeleccion) return null;

    try {
      const [pickedHandle] = await window.showOpenFilePicker({
        id: "m3m_consolidado_1_2027",
        multiple: false,
        types: [
          {
            description: "Excel Consolidado 3M 2027 (.xlsx)",
            accept: {
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"]
            }
          }
        ]
      });
      await guardarHandleConsolidadoPorClave("archivo_consolidado_labeling_2027", pickedHandle);
      return pickedHandle;
    } catch {
      return null;
    }
  }

 async function obtenerArchivoDestinoConsolidadoNivel2() {
    if (!window.showOpenFilePicker) return null;

    let fileHandle = await obtenerHandleConsolidadoPorClave("archivo_consolidado_labeling_nivel2_2027");
    if (fileHandle) {
      try {
        let perm = await fileHandle.queryPermission({ mode: "readwrite" });
        if (perm !== "granted") {
          perm = await fileHandle.requestPermission({ mode: "readwrite" });
        }
        if (perm === "granted") {
          return fileHandle;
        }
      } catch {
        fileHandle = null;
      }
    }

    const confirmarSeleccion = await mostrarConfirmacionConLogo(
      "Vincular Consolidado 2/2 (Complaint Management - 2027)",
      `Seleccione ahora el segundo archivo existente:\nCONSOLIDADO DE REPORTES DE DISCREPANCIAS 2027_LABELING.xlsx\n\n• Ruta Complaint Management:\n${RUTA_LOCAL_NIVEL2_LABELING}\n\nEl sistema guardará exactamente la misma información en ambos archivos desde la fila 3.`,
      "Seleccionar Archivo 2"
    );

    if (!confirmarSeleccion) return null;

    try {
      const [pickedHandle] = await window.showOpenFilePicker({
        id: "m3m_consolidado_2_nivel2_2027",
        multiple: false,
        types: [
          {
            description: "Excel Consolidado Complaint Management 2027 (.xlsx)",
            accept: {
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"]
            }
          }
        ]
      });
      await guardarHandleConsolidadoPorClave("archivo_consolidado_labeling_nivel2_2027", pickedHandle);
      return pickedHandle;
    } catch {
      return null;
    }
  }
  function colLetrasAIndice(colStr) {
    let n = 0;
    for (let i = 0; i < colStr.length; i++) {
      n = n * 26 + (colStr.charCodeAt(i) - 64);
    }
    return n;
  }

  function limpiarTextoXml(valor) {
    if (valor === null || valor === undefined) return "";
    return String(valor).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  }

  // Convierte "DD/MM/YYYY", "DD-MM-YYYY" o "YYYY-MM-DD" al número serial de fecha de Excel
  function fechaASerialExcel(valor) {
    const str = String(valor || "").trim();
    if (!str || str === "-") return null;

    let dd, mm, yyyy;
    let m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      dd = parseInt(m[1], 10);
      mm = parseInt(m[2], 10);
      yyyy = parseInt(m[3], 10);
    } else {
      m = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
      if (m) {
        yyyy = parseInt(m[1], 10);
        mm = parseInt(m[2], 10);
        dd = parseInt(m[3], 10);
      } else {
        return null;
      }
    }

    const utcMs = Date.UTC(yyyy, mm - 1, dd);
    if (isNaN(utcMs)) return null;
    return Math.round((utcMs - Date.UTC(1899, 11, 30)) / 86400000);
  }

function obtenerUltimaFilaDom(sheetData) {
    let maxRow = 2; // Fila 1 título, Fila 2 encabezados (primer registro siempre en fila 3)
    const rows = Array.from(sheetData.getElementsByTagNameNS(NS_EXCEL, "row"));
    for (const row of rows) {
      const rNum = parseInt(row.getAttribute("r"), 10);
      if (isNaN(rNum) || rNum <= 2) continue;

      const cells = Array.from(row.getElementsByTagNameNS(NS_EXCEL, "c"));
      let tieneDato = false;
      for (const c of cells) {
        const ref = c.getAttribute("r") || "";
        const colMatch = ref.match(/^([A-Z]+)/);
        if (!colMatch) continue;
        const colIdx = colLetrasAIndice(colMatch[1]);
        if (colIdx > 13) continue; // Ignorar columnas N y O (fórmulas pre-cargadas)

        const vNode = c.getElementsByTagNameNS(NS_EXCEL, "v")[0];
        const tNode = c.getElementsByTagNameNS(NS_EXCEL, "t")[0];
        if (
          (vNode && vNode.textContent.trim() !== "") ||
          (tNode && tNode.textContent.trim() !== "")
        ) {
          tieneDato = true;
          break;
        }
      }
      if (tieneDato && rNum > maxRow) {
        maxRow = rNum;
      }
    }
    return maxRow;
  }

  // Actualiza o crea UNA sola celda (A-M) manteniendo intactas las celdas N y O y el orden de columnas
  function establecerCeldaEnFila(doc, rowEl, colLetra, rowNumber, valor, esNumero, styleFallback) {
    const ns = doc.documentElement.namespaceURI || NS_EXCEL;
    const ref = `${colLetra}${rowNumber}`;
    const targetColIdx = colLetrasAIndice(colLetra);

    const celdas = Array.from(rowEl.getElementsByTagNameNS(ns, "c"));
    let cell = celdas.find((c) => c.getAttribute("r") === ref);

    if (!cell) {
      cell = doc.createElementNS(ns, "c");
      cell.setAttribute("r", ref);

      const siguiente = celdas.find((c) => {
        const m = (c.getAttribute("r") || "").match(/^([A-Z]+)/);
        return m && colLetrasAIndice(m[1]) > targetColIdx;
      });
      if (siguiente) {
        rowEl.insertBefore(cell, siguiente);
      } else {
        rowEl.appendChild(cell);
      }
    }

    // Heredar siempre el estilo de la fila anterior (mantiene DD/MM/AAAA en B y J)
    if (styleFallback) {
      cell.setAttribute("s", styleFallback);
    }

    // Limpiar solo el contenido de esta celda
    while (cell.firstChild) {
      cell.removeChild(cell.firstChild);
    }
    cell.removeAttribute("t");

    if (valor === null || valor === undefined || String(valor).trim() === "") {
      return;
    }

    if (esNumero && /^-?\d+(\.\d+)?$/.test(String(valor).trim())) {
      const v = doc.createElementNS(ns, "v");
      v.textContent = String(valor).trim();
      cell.appendChild(v);
    } else {
      const texto = limpiarTextoXml(valor);
      cell.setAttribute("t", "inlineStr");
      const isNode = doc.createElementNS(ns, "is");
      const tNode = doc.createElementNS(ns, "t");
      if (/^\s|\s$/.test(texto)) {
        tNode.setAttributeNS(NS_XML, "xml:space", "preserve");
      }
      tNode.textContent = texto;
      isNode.appendChild(tNode);
      cell.appendChild(isNode);
    }
  }

  // Crea un clon de estilo en xl/styles.xml conservando bordes, fuente y formato numérico, pero con fillId="0" (sin color)
  async function crearGestorEstilosSinRelleno(zip, parser, serializer) {
    const stylesEntry = obtenerEntradaZipSegura(zip, "xl/styles.xml");
    if (!stylesEntry) {
      return {
        obtenerEstiloSinRelleno: (s) => s,
        guardarSiModificado: () => {}
      };
    }

    const stylesXmlStr = await stylesEntry.file.async("string");
    const stylesDoc = parser.parseFromString(stylesXmlStr, "application/xml");
    const cellXfsNode = stylesDoc.getElementsByTagNameNS(NS_EXCEL, "cellXfs")[0];
    if (!cellXfsNode) {
      return {
        obtenerEstiloSinRelleno: (s) => s,
        guardarSiModificado: () => {}
      };
    }

    const xfNodes = Array.from(cellXfsNode.getElementsByTagNameNS(NS_EXCEL, "xf"));
    const cacheSinRelleno = new Map();
    const firmasExistentes = new Map();
    let modificado = false;

    const firmaXf = (xfEl) => {
      const attrs = Array.from(xfEl.attributes)
        .map((a) => `${a.name}=${a.value}`)
        .sort()
        .join("|");
      return `${attrs}::${xfEl.innerHTML || ""}`;
    };

    xfNodes.forEach((xf, idx) => {
      if ((xf.getAttribute("fillId") || "0") === "0") {
        firmasExistentes.set(firmaXf(xf), String(idx));
      }
    });

    const obtenerEstiloSinRelleno = (styleIdxStr) => {
      if (styleIdxStr === null || styleIdxStr === undefined || String(styleIdxStr).trim() === "") {
        return null;
      }
      const key = String(styleIdxStr).trim();
      if (cacheSinRelleno.has(key)) return cacheSinRelleno.get(key);

      const idx = parseInt(key, 10);
      if (isNaN(idx) || idx < 0 || idx >= xfNodes.length) {
        cacheSinRelleno.set(key, key);
        return key;
      }

      const xfOrig = xfNodes[idx];
      if ((xfOrig.getAttribute("fillId") || "0") === "0") {
        cacheSinRelleno.set(key, key);
        return key;
      }

      const nuevoXf = xfOrig.cloneNode(true);
      nuevoXf.setAttribute("fillId", "0");
      nuevoXf.removeAttribute("applyFill");

      const firma = firmaXf(nuevoXf);
      if (firmasExistentes.has(firma)) {
        const idxReutilizado = firmasExistentes.get(firma);
        cacheSinRelleno.set(key, idxReutilizado);
        return idxReutilizado;
      }

      cellXfsNode.appendChild(nuevoXf);
      xfNodes.push(nuevoXf);
      const nuevoIdx = String(xfNodes.length - 1);
      cellXfsNode.setAttribute("count", String(xfNodes.length));
      firmasExistentes.set(firma, nuevoIdx);
      cacheSinRelleno.set(key, nuevoIdx);
      modificado = true;
      return nuevoIdx;
    };

    const guardarSiModificado = () => {
      if (modificado) {
        zip.file(stylesEntry.rutaReal, serializer.serializeToString(stylesDoc));
      }
    };

    return { obtenerEstiloSinRelleno, guardarSiModificado };
  }

  // Limpia el valor cacheado (#N/A) en N y O dejando intactas las fórmulas <f> y quitando relleno previo
  function refrescarFormulasNO(doc, rowEl, rowNumber, obtenerEstiloSinRelleno) {
    const ns = doc.documentElement.namespaceURI || NS_EXCEL;
    const celdas = Array.from(rowEl.getElementsByTagNameNS(ns, "c"));
    ["N", "O"].forEach((col) => {
      const cell = celdas.find((c) => c.getAttribute("r") === `${col}${rowNumber}`);
      if (!cell) return;
      if (obtenerEstiloSinRelleno && cell.getAttribute("s")) {
        const sLimpio = obtenerEstiloSinRelleno(cell.getAttribute("s"));
        if (sLimpio) cell.setAttribute("s", sLimpio);
      }
      if (cell.getAttribute("t") === "e" || cell.getAttribute("t") === "str") {
        cell.removeAttribute("t");
      }
      const vNode = cell.getElementsByTagNameNS(ns, "v")[0];
      if (vNode) cell.removeChild(vNode);
    });
  }

  function actualizarFilaConsolidado(doc, sheetData, rowNumber, celdasConfig, obtenerEstiloSinRelleno) {
    const ns = doc.documentElement.namespaceURI || NS_EXCEL;
    const rows = Array.from(sheetData.getElementsByTagNameNS(ns, "row"));

    // Solo heredar estilos de la fila anterior a partir de la fila 4
    // (evita copiar el estilo de encabezado de la fila 2 al primer registro en fila 3)
    const prevRow =
      rowNumber > 3
        ? rows.find((r) => parseInt(r.getAttribute("r"), 10) === rowNumber - 1)
        : null;
    const estilosPrevios = {};
    if (prevRow) {
      Array.from(prevRow.getElementsByTagNameNS(ns, "c")).forEach((c) => {
        const m = (c.getAttribute("r") || "").match(/^([A-Z]+)/);
        if (m && c.getAttribute("s")) {
          const sOrig = c.getAttribute("s");
          estilosPrevios[m[1]] = obtenerEstiloSinRelleno
            ? obtenerEstiloSinRelleno(sOrig)
            : sOrig;
        }
      });
    }

    let targetRow = rows.find((r) => parseInt(r.getAttribute("r"), 10) === rowNumber);
    if (!targetRow) {
      targetRow = doc.createElementNS(ns, "row");
      targetRow.setAttribute("r", String(rowNumber));
      const nextRow = rows.find((r) => parseInt(r.getAttribute("r"), 10) > rowNumber);
      if (nextRow) {
        sheetData.insertBefore(targetRow, nextRow);
      } else {
        sheetData.appendChild(targetRow);
      }
    }

    // Si es la fila 3 (primer registro), conservar el estilo propio de sus celdas A..M sin relleno
    if (rowNumber === 3 && obtenerEstiloSinRelleno) {
      Array.from(targetRow.getElementsByTagNameNS(ns, "c")).forEach((c) => {
        const m = (c.getAttribute("r") || "").match(/^([A-Z]+)/);
        if (!m || colLetrasAIndice(m[1]) > 13) return;
        const sActual = c.getAttribute("s");
        if (sActual) {
          estilosPrevios[m[1]] = obtenerEstiloSinRelleno(sActual);
        }
      });
    }

    // Quitar cualquier formato/relleno aplicado a nivel de fila (<row s="..." customFormat="1">)
    targetRow.removeAttribute("s");
    targetRow.removeAttribute("customFormat");

    // Escribir únicamente columnas A..M sin relleno de color, manteniendo intactas N..O
    celdasConfig.forEach(({ col, val, esNumero }) => {
      establecerCeldaEnFila(
        doc,
        targetRow,
        col,
        rowNumber,
        val,
        esNumero,
        estilosPrevios[col] || null
      );
    });

    refrescarFormulasNO(doc, targetRow, rowNumber, obtenerEstiloSinRelleno);
  }
  function actualizarDimensionSegura(doc, sheetData, ultimaFilaEscrita) {
    const ns = doc.documentElement.namespaceURI || NS_EXCEL;
    const dimNode = doc.getElementsByTagNameNS(ns, "dimension")[0];
    if (!dimNode) return;

    const rows = Array.from(sheetData.getElementsByTagNameNS(ns, "row"));
    let maxRowXml = ultimaFilaEscrita;
    rows.forEach((r) => {
      const n = parseInt(r.getAttribute("r"), 10);
      if (!isNaN(n) && n > maxRowXml) maxRowXml = n;
    });

    const refActual = dimNode.getAttribute("ref") || "A1:O1";
    const match = refActual.match(/^([A-Z]+\d+):([A-Z]+)(\d+)$/);
    const inicio = match ? match[1] : "A1";
    const colFin = match && colLetrasAIndice(match[2]) >= 15 ? match[2] : "O";
    const filaFin = Math.max(match ? parseInt(match[3], 10) : 1, maxRowXml);

    dimNode.setAttribute("ref", `${inicio}:${colFin}${filaFin}`);
  }

  async function eliminarCalcChain(zip) {
    zip.remove("xl/calcChain.xml");

    const ctFile = zip.file("[Content_Types].xml");
    if (ctFile) {
      const ctXml = await ctFile.async("string");
      zip.file(
        "[Content_Types].xml",
        ctXml.replace(/<Override[^>]*calcChain\.xml[^>]*\/>/gi, "")
      );
    }

    const relsFile = zip.file("xl/_rels/workbook.xml.rels");
    if (relsFile) {
      const relsXml = await relsFile.async("string");
      zip.file(
        "xl/_rels/workbook.xml.rels",
        relsXml.replace(/<Relationship[^>]*calcChain\.xml[^>]*\/>/gi, "")
      );
    }
  }

  function obtenerEntradaZipSegura(zip, rutaBuscada) {
    const normalizada = decodeURIComponent(String(rutaBuscada || ""))
      .replace(/\\/g, "/")
      .replace(/^\/+/, "")
      .replace(/^\.\//, "");

    // Resolver segmentos ".." (ej. "xl/../xl/worksheets/sheet1.xml")
    const partes = [];
    for (const seg of normalizada.split("/")) {
      if (!seg || seg === ".") continue;
      if (seg === "..") partes.pop();
      else partes.push(seg);
    }
    const rutaLimpia = partes.join("/");

    // 1) Búsqueda exacta
    const exacto = zip.file(rutaLimpia);
    if (exacto) return { file: exacto, rutaReal: rutaLimpia };

    // 2) Búsqueda insensible a mayúsculas/minúsculas
    const objetivoLower = rutaLimpia.toLowerCase();
    const claveReal = Object.keys(zip.files).find(
      (k) => k.toLowerCase() === objetivoLower
    );
    if (claveReal) {
      return { file: zip.file(claveReal), rutaReal: claveReal };
    }

    return null;
  }


  
  async function resolverRutaXmlHoja(zip, nombreHojaBuscado) {
    const parser = new DOMParser();
    const wbEntry = obtenerEntradaZipSegura(zip, "xl/workbook.xml");
    const relsEntry = obtenerEntradaZipSegura(zip, "xl/_rels/workbook.xml.rels");

    if (!wbEntry || !relsEntry) {
      throw new Error("El archivo seleccionado no es un Excel (.xlsx) válido o está protegido/dañado.");
    }

    const wbXmlStr = await wbEntry.file.async("string");
    const relsXmlStr = await relsEntry.file.async("string");

    const wbDoc = parser.parseFromString(wbXmlStr, "application/xml");
    const relsDoc = parser.parseFromString(relsXmlStr, "application/xml");

    const sheets = Array.from(wbDoc.getElementsByTagNameNS(NS_EXCEL, "sheet"));
    const objetivo = nombreHojaBuscado.trim().toUpperCase();

    const sheetNode = sheets.find(
      (s) => (s.getAttribute("name") || "").trim().toUpperCase() === objetivo
    );
    if (!sheetNode) {
      throw new Error(`No se encontró la hoja "${nombreHojaBuscado}" en el archivo Consolidado.`);
    }

    const rId = sheetNode.getAttributeNS(NS_REL, "id") || sheetNode.getAttribute("r:id");
    const rels = Array.from(relsDoc.getElementsByTagName("Relationship"));
    const relNode = rels.find((r) => r.getAttribute("Id") === rId);
    if (!relNode) {
      throw new Error(`No se encontró la relación XML para la hoja "${nombreHojaBuscado}".`);
    }

    let target = String(relNode.getAttribute("Target") || "").replace(/\\/g, "/");
    if (target.startsWith("/")) {
      target = target.replace(/^\/+/, "");
    } else if (!target.toLowerCase().startsWith("xl/")) {
      target = "xl/" + target;
    }

    const sheetEntry = obtenerEntradaZipSegura(zip, target);
    if (!sheetEntry) {
      throw new Error(`No se encontró el XML interno "${target}" para la hoja "${nombreHojaBuscado}".`);
    }

    return {
      rutaXml: sheetEntry.rutaReal,
      nombreHojaReal: sheetNode.getAttribute("name")
    };
  }

  async function eliminarHandleConsolidadoPorClave(clave) {
    try {
      const db = await abrirDbHandleConsolidado();
      return await new Promise((resolve) => {
        const tx = db.transaction("handles", "readwrite");
        tx.objectStore("handles").delete(clave);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignorar error de limpieza
    }
  }

  function esperarMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function escribirGruposEnArchivoConsolidado(
    fileHandle,
    gruposPorHoja,
    mesActual,
    fechaHoy,
    etiquetaArchivo = "Consolidado"
  ) {
    let etapa = "1. LECTURA (getFile / arrayBuffer)";
    try {
      console.info(`[Consolidar Debug][${etiquetaArchivo}] Iniciando ${etapa}`, fileHandle.name);
      const file = await fileHandle.getFile();
      console.info(
        `[Consolidar Debug][${etiquetaArchivo}] Archivo leído: size=${file.size}, lastModified=${new Date(file.lastModified).toISOString()}`
      );
      const arrayBuffer = await file.arrayBuffer();

      etapa = "2. PROCESAMIENTO XML (JSZip)";
      const zip = await JSZip.loadAsync(arrayBuffer);

      const parser = new DOMParser();
      const serializer = new XMLSerializer();
      const gestorEstilos = await crearGestorEstilosSinRelleno(zip, parser, serializer);
      const resumen = [];

      const normalizarFechaDDMMYYYY = (val) => {
        const s = String(val || "").trim();
        const iso = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
        if (iso) {
          return `${iso[3].padStart(2, "0")}/${iso[2].padStart(2, "0")}/${iso[1]}`;
        }
        const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
        if (m) {
          const p1 = parseInt(m[1], 10);
          const p2 = parseInt(m[2], 10);
          const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
          if (p2 > 12 && p1 <= 12) {
            return `${String(p2).padStart(2, "0")}/${String(p1).padStart(2, "0")}/${yyyy}`;
          }
          return `${String(p1).padStart(2, "0")}/${String(p2).padStart(2, "0")}/${yyyy}`;
        }
        return s;
      };

      for (const [nombreHojaObjetivo, listaFilas] of Object.entries(gruposPorHoja)) {
        if (listaFilas.length === 0) continue;

        const { rutaXml, nombreHojaReal } = await resolverRutaXmlHoja(zip, nombreHojaObjetivo);
        const sheetZipFile = zip.file(rutaXml);
        if (!sheetZipFile) {
          throw new Error(`No se pudo leer la hoja "${nombreHojaReal}" (${rutaXml}).`);
        }
        const sheetXmlStr = await sheetZipFile.async("string");
        const sheetDoc = parser.parseFromString(sheetXmlStr, "application/xml");
        const sheetData = sheetDoc.getElementsByTagNameNS(NS_EXCEL, "sheetData")[0];
        if (!sheetData) throw new Error(`No se encontró <sheetData> en "${nombreHojaReal}".`);

        let filaActual = obtenerUltimaFilaDom(sheetData);
        const filaInicio = filaActual + 1;

        // Ordenar ascendentemente por el correlativo de la Columna C (col_q_nro_reporte)
        // y mantener el orden de captura entre ítems del mismo correlativo
        const obtenerNumCorrelativo = (reg) => {
          const m = String(reg.col_q_nro_reporte || "").trim().match(/^(\d+)/);
          return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
        };

        const filasOrdenadasPorCorrelativo = listaFilas
          .map((reg, idx) => ({ reg, idx, corr: obtenerNumCorrelativo(reg) }))
          .sort((a, b) => (a.corr !== b.corr ? a.corr - b.corr : a.idx - b.idx))
          .map((item) => item.reg);

        filasOrdenadasPorCorrelativo.forEach((reg) => {
          filaActual++;

          const fechaTextoDDMMYYYY = normalizarFechaDDMMYYYY(reg.col_c_fecha || fechaHoy);
          const serialVenc = fechaASerialExcel(reg.col_k_vencimiento);
          const vencValido = typeof serialVenc === "number" && Number.isFinite(serialVenc);
          const nroCorrelativo = String(reg.col_q_nro_reporte || "").trim().slice(0, 4);
          const traspasoTxt = String(reg.col_d_traspaso || "").trim();
          const stockTxt = String(reg.col_j_stock ?? "").trim().replace(",", ".");
          const stockEsNum = stockTxt !== "" && Number.isFinite(Number(stockTxt));

          const celdasConfig = [
            { col: "A", val: mesActual, esNumero: false },
            { col: "B", val: fechaTextoDDMMYYYY, esNumero: false },
            { col: "C", val: nroCorrelativo, esNumero: false },
            { col: "D", val: reg.col_e_embarque || "", esNumero: false },
            { col: "E", val: reg.col_g_sku || "", esNumero: false },
            { col: "F", val: reg.col_h_descripcion || "", esNumero: false },
            { col: "G", val: reg.col_i_um || "", esNumero: false },
            { col: "H", val: stockEsNum ? Number(stockTxt) : (reg.col_j_stock || ""), esNumero: stockEsNum },
            { col: "I", val: reg.col_f_lote || "-", esNumero: false },
            { col: "J", val: vencValido ? serialVenc : (reg.col_k_vencimiento || "-"), esNumero: vencValido },
            { col: "K", val: traspasoTxt, esNumero: /^\d+$/.test(traspasoTxt) },
            { col: "L", val: reg.col_l_cod_discrepancia || "", esNumero: false },
            { col: "M", val: reg.col_m_desc_problema || "", esNumero: false }
          ];

          actualizarFilaConsolidado(
            sheetDoc,
            sheetData,
            filaActual,
            celdasConfig,
            gestorEstilos.obtenerEstiloSinRelleno
          );
        });

        actualizarDimensionSegura(sheetDoc, sheetData, filaActual);
        zip.file(rutaXml, serializer.serializeToString(sheetDoc));
        resumen.push(`• ${nombreHojaReal}: ${listaFilas.length} fila(s) (filas ${filaInicio} a ${filaActual})`);
      }

      gestorEstilos.guardarSiModificado();
      await eliminarCalcChain(zip);

      const nuevoBlob = await zip.generateAsync({
        type: "blob",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        compression: "DEFLATE"
      });

      etapa = "3. APERTURA STREAM (createWritable)";
      console.info(`[Consolidar Debug][${etiquetaArchivo}] Ejecutando ${etapa}`);
      const writable = await fileHandle.createWritable();

      etapa = "4. ESCRITURA Y CIERRE (write / close)";
      console.info(`[Consolidar Debug][${etiquetaArchivo}] Ejecutando ${etapa}`);
      await writable.write(nuevoBlob);
      await writable.close();

      console.info(`[Consolidar Debug][${etiquetaArchivo}] Guardado completado OK`);
      return resumen;
    } catch (err) {
      err.etapaDetalle = `[${etiquetaArchivo}] Falló en ${etapa}`;
      console.error(`[Consolidar Debug] ${err.etapaDetalle}:`, err);
      throw err;
    }
  }

  async function escribirConReintentoOneDrive(
    fileHandle,
    claveIndexedDb,
    gruposPorHoja,
    mesActual,
    fechaHoy,
    etiquetaArchivo
  ) {
    const maxIntentos = 3;
    let ultimoError = null;

    for (let intento = 1; intento <= maxIntentos; intento++) {
      try {
        if (intento > 1) {
          console.warn(
            `[Consolidar Debug][${etiquetaArchivo}] Reintento ${intento}/${maxIntentos} tras sincronización de OneDrive...`
          );
          await esperarMs(700 * (intento - 1));
        }
        return await escribirGruposEnArchivoConsolidado(
          fileHandle,
          gruposPorHoja,
          mesActual,
          fechaHoy,
          etiquetaArchivo
        );
      } catch (err) {
        ultimoError = err;
        const msg = String(err && err.message ? err.message : "");
        const esCambioEstadoOneDrive =
          msg.includes("state cached in an interface object") ||
          msg.includes("state had changed since it was read from disk");

        if (!esCambioEstadoOneDrive || intento === maxIntentos) {
          if (esCambioEstadoOneDrive || err.name === "NotFoundError") {
            await eliminarHandleConsolidadoPorClave(claveIndexedDb);
          }
          throw err;
        }
      }
    }

    throw ultimoError;
  }

  if (btnConsolidarDatos) {
    btnConsolidarDatos.addEventListener("click", async () => {
      if (hojaRegistros.length === 0) {
        return mostrarErrorEstado("Sin datos", "No hay registros cargados para consolidar.");
      }

      const faltanReportes = hojaRegistros.some(
        (r) => String(r.col_e_embarque || "").trim() && !String(r.col_q_nro_reporte || "").trim()
      );
      if (faltanReportes) {
        return mostrarErrorEstado(
          "Falta N° de Reporte",
          "Primero ejecute 'Generar Nro Reporte' antes de consolidar los datos."
        );
      }

      try {
        const fileHandle1 = await obtenerArchivoDestinoConsolidado();
        if (!fileHandle1) return;

        const fileHandle2 = await obtenerArchivoDestinoConsolidadoNivel2();
        if (!fileHandle2) return;

        mostrarCargando(
          "Consolidando Datos...",
          "Guardando filas nuevas en ambos archivos Consolidado 2027 (Acondicionado y Complaint Management)..."
        );

        const mesActual = obtenerMesActualEspanol();
        const fechaHoy = fechaHoyDDMMYYYY();

        const filasValidas = hojaRegistros.filter(
          (r) => String(r.col_e_embarque || "").trim() !== ""
        );

        const gruposPorHoja = {
          "NO MEDICO": filasValidas.filter(
            (r) => String(r.col_p_tipo_medico || "").trim().toUpperCase() !== "MEDICO SIN RS"
          ),
          "MEDICO SIN RS": filasValidas.filter(
            (r) => String(r.col_p_tipo_medico || "").trim().toUpperCase() === "MEDICO SIN RS"
          )
        };

        const resumen1 = await escribirConReintentoOneDrive(
          fileHandle1,
          "archivo_consolidado_labeling_2027",
          gruposPorHoja,
          mesActual,
          fechaHoy,
          "Archivo 1: Acondicionado (2027)"
        );

        const resumen2 = await escribirConReintentoOneDrive(
          fileHandle2,
          "archivo_consolidado_labeling_nivel2_2027",
          gruposPorHoja,
          mesActual,
          fechaHoy,
          "Archivo 2: Complaint Management (2027)"
        );

        mostrarCompletado(
          "Consolidado 2027 Actualizado (2 Archivos)",
          `1) Acondicionado (2027):\n${resumen1.join("\n")}\n\n2) Complaint Management (2027):\n${resumen2.join("\n")}`
        );
      } catch (err) {
        const detalleEtapa = err && err.etapaDetalle ? `${err.etapaDetalle}\n` : "";
        mostrarErrorEstado(
          "Error al consolidar datos",
          `${detalleEtapa}${err.message}\n\n(Si el error persiste, verifique que el Excel no esté abierto y vuelva a presionar Consolidar Datos para re-vincularlo).`
        );
      }
    });
  } 
  // =========================================================================
  // 14. INICIALIZACIÓN AL CARGAR LA PÁGINA
  // =========================================================================
  (async () => {
    await cargarMaestrosDesdeSupabase();
    await cargarEstadoDesdeSupabase();
  })();
});