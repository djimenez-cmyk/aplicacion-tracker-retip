import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import TopNavigation from "components/ui/TopNavigation";
import NotificationAlertBar from "components/ui/NotificationAlertBar";
import Icon from "components/AppIcon";

import CustomerDocumentForm from "./components/CustomerDocumentForm";
import OrderLinesTable from "./components/OrderLinesTable";
import EvidenceCapture from "./components/EvidenceCapture";
import GeneratedLotsPreview from "./components/GeneratedLotsPreview";
import ActionBar from "./components/ActionBar";
import SuccessModal from "./components/SuccessModal";
import { supabase } from "../../lib/supabase";
import { generateLotLabelsPDF } from "../../utils/generateLotLabels";

const TODAY = new Date()?.toISOString()?.split("T")?.[0];
const INITIAL_FORM = {
  documentId: "",
  customer: "",
  receptionDate: TODAY,
  commitmentDate: "",
  observations: "",
};
const INITIAL_LINE = { id: Date.now(), herramientaId: "", partNumber: "", tool: "", description: "", quantity: "", prioridadId: "" };

function generateDocumentId() {
  const now = new Date();
  const seq = String(Math.floor(Math.random() * 9000) + 1000);
  return `ODC-${now?.getFullYear()}-${seq}`;
}

export default function OrderReception() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [lines, setLines] = useState([{ ...INITIAL_LINE }]);
  const [photos, setPhotos] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [lineErrors, setLineErrors] = useState([]);
  const [isDraft, setIsDraft] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [completedDocId, setCompletedDocId] = useState("");
  const [savedDocumentoUUID, setSavedDocumentoUUID] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData?.documentId?.trim()) errors.documentId = "El ID del documento es requerido";
    if (!formData?.customer) errors.customer = "Seleccione un cliente";
    if (!formData?.receptionDate) errors.receptionDate = "La fecha de recepción es requerida";
    if (!formData?.commitmentDate) errors.commitmentDate = "La fecha compromiso es requerida";
    return errors;
  };

  const validateLines = () => {
    return lines?.map((line) => {
      const err = {};
      if (!line?.partNumber?.trim()) err.partNumber = "Requerido";
      if (!line?.tool?.trim()) err.tool = "Requerido";
      if (!line?.quantity || Number(line?.quantity) < 1) err.quantity = "Requerido";
      return err;
    });
  };

  const hasValidLines = lines?.some(
    (l) => l?.partNumber && l?.tool && l?.quantity
  );

  const saveDocumentToSupabase = async (estado) => {
    const docId = formData?.documentId || generateDocumentId();

    // Upsert documento cliente
    const { data: docData, error: docError } = await supabase?.from("documentos_cliente")?.upsert(
        {
          documento_id: docId,
          cliente_id: formData?.customer || null,
          fecha_recepcion: formData?.receptionDate,
          fecha_compromiso: formData?.commitmentDate,
          observaciones: formData?.observations || null,
          updated_at: new Date()?.toISOString(),
        },
        { onConflict: "documento_id" }
      )?.select("id")?.single();

    if (docError) throw docError;

    const documentoUUID = docData?.id;
    setSavedDocumentoUUID(documentoUUID);

    // Delete existing lines and re-insert
    await supabase?.from("lineas_pedido")?.delete()?.eq("documento_id", documentoUUID);

    const validLines = lines?.filter((l) => l?.partNumber && l?.tool && l?.quantity);
    if (validLines?.length > 0) {
      const lineasInsert = validLines?.map((line, idx) => ({
        documento_id: documentoUUID,
        herramienta_id: line?.herramientaId || null,
        numero_parte: line?.partNumber,
        herramienta: line?.tool,
        descripcion: line?.description || null,
        cantidad: Number(line?.quantity),
        orden: idx + 1,
        prioridad_id: line?.prioridadId || null,
      }));

      const { error: lineasError } = await supabase?.from("lineas_pedido")?.insert(lineasInsert);
      if (lineasError) throw lineasError;
    }

    return docId;
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    try {
      await saveDocumentToSupabase("borrador");
      setIsDraft(true);
      showToast("Borrador guardado correctamente", "success");
    } catch (err) {
      console.error("Error guardando borrador:", err);
      showToast("Error al guardar el borrador", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerateLots = async () => {
    const fErr = validateForm();
    const lErr = validateLines();
    const hasLineErr = lErr?.some((e) => Object.keys(e)?.length > 0);
    if (Object.keys(fErr)?.length > 0 || hasLineErr) {
      setFormErrors(fErr);
      setLineErrors(lErr);
      showToast("Corrija los errores antes de generar lotes", "error");
      return;
    }
    setFormErrors({});
    setLineErrors([]);
  };

  const handleSendEmail = async ( documentId,customerName,receptionDate,lines) => {
    //console.log("ENTRO A LA FUNCION");
    //console.log(lines);
    const validLines = lines?.filter((l) => l?.partNumber && l?.tool && l?.quantity);
    if (!validLines) {
      return;
    }
    try {
      const { data: usuarios, error } = await supabase
        .from("cat_usuarios")
        .select("email, cat_roles!inner(nombre)")
        .in("cat_roles.nombre", ["Gte. Tool Center","Almacen","Atn Clientes"]);

      if (error) {
        console.error(error);
        return;
      }
      /*
      console.log("INFO DATOS");
      console.log(lines);
      console.log(usuarios);
      console.log(documentId);
      console.log(customerName);
      console.log(receptionDate);
      */
      //const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      //const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      
      await supabase.functions.invoke("send-order-reception-email", {
        body: {
          lineas: lines,
          usuarios: usuarios,
          documento: documentId,
          client: customerName,
          receptionDate: receptionDate,
        },
      });
      
    } catch (err) {
      console.error("Error en uso de api:", err);
    }
  }


  const handleCompleteOrder = async () => {
    const fErr = validateForm();
    const lErr = validateLines();
    const hasLineErr = lErr?.some((e) => Object.keys(e)?.length > 0);
    if (Object.keys(fErr)?.length > 0 || hasLineErr) {
      setFormErrors(fErr);
      setLineErrors(lErr);
      showToast("Corrija los errores antes de completar el pedido", "error");
      return;
    }
    setFormErrors({});
    setLineErrors([]);
    setIsCompleting(true);
    try {
      const docId = await saveDocumentToSupabase("completado");
      setCompletedDocId(docId);

      //const docId = "PRUEBA CC";

      // Fetch saved document UUID
      const { data: docRow } = await supabase
        ?.from("documentos_cliente")
        ?.select("id")
        ?.eq("documento_id", docId)
        ?.single();

        //console.log(docRow);





      

      // Save photo evidence references to DB
      if (docRow?.id && photos?.length > 0) {
        const uploadedPhotos = photos?.filter((p) => p?.storagePath);
        if (uploadedPhotos?.length > 0) {
          const evidenciasInsert = uploadedPhotos?.map((p) => ({
            documento_id: docRow?.id,
            storage_path: p?.storagePath,
            nombre_archivo: p?.name || p?.storagePath,
            tamanio_kb: parseFloat(p?.size) || null,
          }));
          const { error: evidErr } = await supabase
            ?.from("evidencias_recepcion")
            ?.insert(evidenciasInsert);
          if (evidErr) console.error("Error guardando referencias de evidencia:", evidErr);
        }
      }


      let savedLines = lines?.filter((l) => l?.partNumber && l?.tool && l?.quantity);

      if (docRow?.id) {
        const { data: dbLines } = await supabase
          ?.from("lineas_pedido")
          ?.select("lote_id, numero_parte, herramienta, descripcion, cantidad")
          ?.eq("documento_id", docRow?.id)
          ?.order("orden", { ascending: true });

        if (dbLines?.length > 0) {
          savedLines = dbLines?.map((dl) => ({
            loteId: dl?.lote_id,
            partNumber: dl?.numero_parte,
            tool: dl?.herramienta,
            description: dl?.descripcion,
            quantity: dl?.cantidad,
          }));
        }
      }
      //console.log(savedLines);

      // Resolve customer name
      const { data: clienteRow } = await supabase
        ?.from("cat_clientes")
        ?.select("nombre")
        ?.eq("id", formData?.customer)
        ?.single();

      

      await handleSendEmail(docId,clienteRow?.nombre || formData?.customer || "",formData?.receptionDate,savedLines);

      // Generate PDF labels
      /*
      await generateLotLabelsPDF({
        documentId: docId,
        customerName: clienteRow?.nombre || formData?.customer || "",
        receptionDate: formData?.receptionDate,
        lines: savedLines,
      });
      */

      setShowSuccess(true);
    } catch (err) {
      console.error("Error completando pedido:", err);
      showToast("Error al guardar el pedido en la base de datos", "error");
    } finally {
      setIsCompleting(false);
    }
  };

  const handleNewOrder = () => {
    setFormData(INITIAL_FORM);
    setLines([{ ...INITIAL_LINE, id: Date.now() }]);
    setPhotos([]);
    setFormErrors({});
    setLineErrors([]);
    setIsDraft(false);
    setShowSuccess(false);
    setSavedDocumentoUUID(null);
  };

  

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <TopNavigation />
      {/*<NotificationAlertBar hasNotifications={true} />*/}
      {/* Page offset for fixed nav + notification bar */}
      <div className="pt-[60px]">

        <main className="px-4 md:px-6 lg:px-8 py-4 md:py-6 max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 md:mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Icon name="PackageOpen" size={20} color="var(--color-primary)" strokeWidth={2} />
                <h1 className="font-heading font-bold text-xl md:text-2xl text-[var(--color-text-primary)]">
                  Recepción de Pedidos
                </h1>
              </div>
              <p className="font-caption text-sm text-[var(--color-text-secondary)]">
                Crear Documento Cliente (ODC) y registrar líneas de pedido
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isDraft && (
                <span className="flex items-center gap-1.5 font-caption text-xs px-3 py-1.5 bg-amber-100 text-amber-800 border border-amber-200 rounded-full">
                  <Icon name="Clock" size={12} color="currentColor" strokeWidth={2} />
                  Borrador
                </span>
              )}
              <button
                onClick={() => navigate("/production-dashboard")}
                className="flex items-center gap-2 px-3 py-2 rounded-md font-caption text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-muted)] border border-[var(--color-border)] transition-all"
                style={{ minHeight: "44px" }}
              >
                <Icon name="LayoutDashboard" size={16} color="currentColor" strokeWidth={2} />
                <span className="hidden sm:inline">Dashboard</span>
              </button>
            </div>
          </div>

          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 mb-4 md:mb-6" aria-label="Navegación de ruta">
            <button
              onClick={() => navigate("/production-dashboard")}
              className="font-caption text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
            >
              Dashboard
            </button>
            <Icon name="ChevronRight" size={12} color="var(--color-text-secondary)" strokeWidth={2} />
            <span className="font-caption text-xs text-[var(--color-primary)] font-medium">
              Recepción de Pedidos
            </span>
          </nav>

          {/* Main Content */}
          <div className="space-y-4 md:space-y-6">
            {/* Customer Document Form */}
            <CustomerDocumentForm
              formData={formData}
              onChange={setFormData}
              errors={formErrors}
            />

            {/* Order Lines Table */}
            <OrderLinesTable
              lines={lines}
              onChange={setLines}
              errors={lineErrors}
              selectedCustomer={formData?.customer}
            />

            {/* Evidence Capture */}
            <EvidenceCapture
              photos={photos}
              onPhotosChange={setPhotos}
              documentoId={savedDocumentoUUID}
            />

            {/* Generated Lots Preview */}
            <GeneratedLotsPreview
              lines={lines}
              documentId={formData?.documentId}
            />

            {/* Action Bar */}
            <ActionBar
              onSaveDraft={handleSaveDraft}
              onCompleteOrder={handleCompleteOrder}
              isSaving={isSaving}
              isCompleting={isCompleting}
              isDraft={isDraft}
              hasValidLines={hasValidLines}
            />
          </div>
        </main>
      </div>
      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccess}
        documentId={completedDocId}
        lotsCount={lines?.filter((l) => l?.partNumber && l?.tool && l?.quantity)?.length}
        onClose={() => setShowSuccess(false)}
        onNewOrder={handleNewOrder}
      />
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-4 md:right-6 z-[400] flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border font-caption text-sm transition-all ${
            toast?.type === "success" ?"bg-[var(--color-success)] text-white border-green-600"
              : toast?.type === "error" ?"bg-[var(--color-error)] text-white border-red-700" :"bg-[var(--color-primary)] text-white border-blue-800"
          }`}
          role="alert"
          aria-live="polite"
        >
          <Icon
            name={toast?.type === "success" ? "CheckCircle" : toast?.type === "error" ? "AlertCircle" : "Info"}
            size={16}
            color="white"
            strokeWidth={2}
          />
          <span>{toast?.message}</span>
        </div>
      )}
    </div>
  );
}