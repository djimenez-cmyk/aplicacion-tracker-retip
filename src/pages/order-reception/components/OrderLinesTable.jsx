import React, { useEffect, useState, useRef } from "react";
import Button from "components/ui/Button";
import Icon from "components/AppIcon";
import { supabase } from "../../../lib/supabase";

const EMPTY_LINE = {
  id: null,
  herramientaId: "",
  partNumber: "",
  tool: "",
  description: "",
  description_tc: "",
  quantity: "",
  prioridadId: "",
  loteId: null,
};

const PRIORIDAD_COLORS = {
  alta:  { bg: "bg-red-100",    text: "text-red-700",    border: "border-red-200"    },
  media: { bg: "bg-amber-100",  text: "text-amber-700",  border: "border-amber-200"  },
  baja:  { bg: "bg-green-100",  text: "text-green-700",  border: "border-green-200"  },
};

const ESTATUS_COLORS = {
  en_espera:   { bg: "bg-amber-100",  text: "text-amber-700"  },
  en_progreso: { bg: "bg-blue-100",   text: "text-blue-700"   },
  completado:  { bg: "bg-green-100",  text: "text-green-700"  },
  cancelado:   { bg: "bg-red-100",    text: "text-red-700"    },
};

// Autocomplete description component
function DescriptionAutocomplete({ index, line, herramientas, loadingHerramientas, selectedCustomer, onSelect, minHeight,fieldName}) {
  let herramientaName = fieldName == 'description' ? 'descripcion' :  'descripcion_tc';
  const fieldValue = line?.[fieldName] || "";
  
  const [inputValue, setInputValue] = useState(fieldValue);

  const [open, setOpen] = useState(false);
  const [filtered, setFiltered] = useState([]);
  const containerRef = useRef(null);


  useEffect(() => {
    setInputValue(line?.[fieldName] || "");
  }, [line, fieldName]);

  useEffect(() => {
    const handleScroll = () => {
      setOpen(false);

      if (inputRef.current) {
        inputRef.current.blur();
      }
    };

    window.addEventListener("scroll", handleScroll, true);

    return () => {
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  // Filter herramientas by description
    useEffect(() => {
      if (!inputValue?.trim()) {
        setFiltered([]);
        return;
      }

      const q = inputValue.toLowerCase();
      

      setFiltered(
        herramientas?.filter((h) =>
          (h?.[herramientaName] || "")
            .toLowerCase()
            .includes(q)
        ) || []
      );
    }, [inputValue, herramientas, fieldName]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef?.current && !containerRef?.current?.contains(e?.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    setInputValue(e?.target?.value);
    setOpen(true);
  };

  const handleSelect = (herramienta) => {
    setInputValue(herramienta?.[herramientaName] || "");
    setOpen(false);
    onSelect(herramienta);
  };

  /*
  const handleFocus = () => {
    if (inputValue?.trim() && filtered?.length > 0) setOpen(true);
  };
  */
  
  const isDisabled = !selectedCustomer || loadingHerramientas;

  const [dropdownPosition, setDropdownPosition] = useState({
    top: 0,
    left: 0,
    width: 0
  });

  const handleFocus = () => {
  if (!inputRef.current) return;

  const rect = inputRef.current.getBoundingClientRect();
    setDropdownPosition({
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width
    });

    if (inputValue.trim() && filtered.length > 0) setOpen(true);
  };

const inputRef = useRef(null);


  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="text"
        ref={inputRef}
        value={inputValue}
        onChange={handleInputChange}
        onFocus={handleFocus}
        placeholder={isDisabled ? "—" : "Buscar por descripción..."}
        disabled={isDisabled}
        className="w-full px-2 py-1.5 rounded border border-[var(--color-border)] text-sm font-body bg-[var(--color-card)] text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)] disabled:opacity-60 disabled:bg-[var(--color-muted)]"
        style={{ minHeight: minHeight || "36px" }}
        autoComplete="off"
      />
      {open && filtered?.length > 0 && (
        <ul className="fixed z-[9999] bg-[var(--color-card)] border border-[var(--color-border)] rounded-md shadow-lg max-h-48 overflow-y-auto"
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width
          }}
        >
          {filtered?.map((h) => (
            <li
              key={h?.id}
              onMouseDown={(e) => { e?.preventDefault(); handleSelect(h); }}
              className="px-3 py-2 cursor-pointer hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-foreground)] transition-colors"
            >
              <span className="font-data text-xs font-semibold text-[var(--color-text-secondary)] mr-2">{h?.numero_parte}</span>
              <span className="font-body text-sm text-[var(--color-text-primary)]">{h?.[herramientaName]}</span>
            </li>
          ))}
        </ul>
      )}
      {open && inputValue?.trim() && filtered?.length === 0 && !loadingHerramientas && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-md shadow-lg px-3 py-2">
          <span className="font-caption text-xs text-[var(--color-text-secondary)]">Sin coincidencias</span>
        </div>
      )}
    </div>
  );
}

export default function OrderLinesTable({ lines, onChange, errors, selectedCustomer }) {
  const [herramientas, setHerramientas] = useState([]);
  const [loadingHerramientas, setLoadingHerramientas] = useState(false);
  const [prioridades, setPrioridades] = useState([]);
  const [estatusList, setEstatusList] = useState([]);

  useEffect(() => {
    const fetchCatalogos = async () => {
      try {
        const [pRes, eRes] = await Promise.all([
          supabase?.from("cat_prioridades")?.select("id, nombre, clave, color")?.eq("estado", true)?.order("orden", { ascending: true }),
          supabase?.from("cat_estatus")?.select("id, nombre, clave, color")?.eq("estado", true)?.order("orden", { ascending: true }),
        ]);
        const pData = pRes?.data ?? [];
        const eData = eRes?.data ?? [];
        if (pData) setPrioridades(pData);
        if (eData) {
          setEstatusList(eData);
          // Set default prioridadId for lines that don't have one yet
          const mediaItem = pData?.find((p) => p?.clave === "media");
          if (mediaItem) {
            onChange(
              lines?.map((line) =>
                !line?.prioridadId ? { ...line, prioridadId: mediaItem?.id } : line
              )
            );
          }
        }
      } catch (err) {
        console.error("Error cargando catálogos:", err);
      }
    };
    fetchCatalogos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const fetchHerramientas = async () => {
      if (!selectedCustomer) {
        setHerramientas([]);
        return;
      }
      setLoadingHerramientas(true);
      try {
        const { data, error } = await supabase?.from("cat_herramientas")?.select("id, numero_parte, descripcion, descripcion_tc,cliente_id")?.eq("cliente_id", selectedCustomer)?.eq("estado", true)?.order("numero_parte", { ascending: true });
        if (!error && data) {
          setHerramientas(data);
        }
      } catch (err) {
        console.error("Error cargando herramientas:", err);
      } finally {
        setLoadingHerramientas(false);
      }
    };
    fetchHerramientas();
  }, [selectedCustomer]);

  const handleLineChange = (index, field, value) => {
    const updated = lines?.map((line, i) =>
      i === index ? { ...line, [field]: value } : line
    );
    onChange(updated);
  };

  const handlePartNumberChange = (index, herramientaId) => {
    const herramienta = herramientas?.find((h) => h?.id === herramientaId);
    const updated = lines?.map((line, i) =>
      i === index
        ? {
            ...line,
            herramientaId: herramientaId,
            partNumber: herramienta?.numero_parte || "",
            tool: herramienta?.numero_parte || "",
            description: herramienta?.descripcion || "",
            description_tc: herramienta?.descripcion_tc || "",
          }
        : line
    );
    onChange(updated);
  };

  const handleDescriptionSelect = (index, herramienta) => {
    const updated = lines?.map((line, i) =>
      i === index
        ? {
            ...line,
            herramientaId: herramienta?.id,
            partNumber: herramienta?.numero_parte || "",
            tool: herramienta?.numero_parte || "",
            description: herramienta?.descripcion || "",
            description_tc: herramienta?.descripcion_tc || ""
          }
        : line
    );
    onChange(updated);
  };
  const handleDescriptionTCSelect = (index, herramienta) => {
    const updated = lines?.map((line, i) =>
      i === index
        ? {
            ...line,
            herramientaId: herramienta?.id,
            partNumber: herramienta?.numero_parte || "",
            tool: herramienta?.numero_parte || "",
            description: herramienta?.descripcion || "",
            description_tc: herramienta?.descripcion_tc || ""
          }
        : line
    );
    onChange(updated);
  };

  const addLine = () => {
    const mediaItem = prioridades?.find((p) => p?.clave === "media");
    onChange([...lines, { ...EMPTY_LINE, id: Date.now(), prioridadId: mediaItem?.id || "" }]);
  };

  const removeLine = (index) => {
    if (lines?.length === 1) return;
    onChange(lines?.filter((_, i) => i !== index));
  };

  const getPrioridadStyle = (clave) => PRIORIDAD_COLORS?.[clave] || PRIORIDAD_COLORS?.media;
  const getEstatusStyle = (clave) => ESTATUS_COLORS?.[clave] || ESTATUS_COLORS?.en_espera;

  // Helper: get clave from id
  const getPrioridadClave = (id) => prioridades?.find((p) => p?.id === id)?.clave || "media";
  const getEstatusClave = (id) => estatusList?.find((e) => e?.id === id)?.clave || "en_espera";
  const getEstatusNombre = (id) => estatusList?.find((e) => e?.id === id)?.nombre || "En Espera";

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-4 md:p-6">
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-[var(--color-accent)] rounded-md">
            <Icon name="List" size={18} color="var(--color-accent-foreground)" strokeWidth={2} />
          </div>
          <div>
            <h2 className="font-heading font-semibold text-base md:text-lg text-[var(--color-text-primary)]">
              Líneas de Pedido
            </h2>
            <p className="font-caption text-xs text-[var(--color-text-secondary)]">
              {lines?.length} línea{lines?.length !== 1 ? "s" : ""} registrada{lines?.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          iconName="Plus"
          iconPosition="left"
          onClick={addLine}
        >
          Agregar Línea
        </Button>
      </div>
      {!selectedCustomer && (
        <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-amber-50 border border-amber-200 rounded-md">
          <Icon name="AlertCircle" size={15} color="#b45309" strokeWidth={2} />
          <p className="font-caption text-xs text-amber-700">
            Seleccione un cliente para filtrar las herramientas disponibles
          </p>
        </div>
      )}
      {selectedCustomer && !loadingHerramientas && herramientas?.length === 0 && (
        <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-blue-50 border border-blue-200 rounded-md">
          <Icon name="Info" size={15} color="#1d4ed8" strokeWidth={2} />
          <p className="font-caption text-xs text-blue-700">
            No hay herramientas registradas para este cliente en el catálogo
          </p>
        </div>
      )}
      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto overflow-y-visible">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)]">
              {["#", "Núm. Parte", "Descripción", "Descripción TC", "Cantidad", "Prioridad", "Estatus", ""]?.map((h) => (
                <th
                  key={h}
                  className="text-left py-2 px-3 font-caption font-medium text-[var(--color-text-secondary)] text-xs uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines?.map((line, index) => {
              const prioClave = getPrioridadClave(line?.prioridadId);
              const prioStyle = getPrioridadStyle(prioClave);
              const estatusClave = getEstatusClave(line?.estatusId);
              const estatusStyle = getEstatusStyle(estatusClave);
              const estatusNombre = getEstatusNombre(line?.estatusId);
              return (
                <tr
                  key={line?.id || index}
                  className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-muted)] transition-colors overflow-visible"
                >
                  <td className="py-3 px-3">
                    <span className="font-data text-xs text-[var(--color-text-secondary)] bg-[var(--color-muted)] px-2 py-1 rounded">
                      {String(index + 1)?.padStart(2, "0")}
                    </span>
                  </td>
                  <td className="py-2 px-2 min-w-[160px]">
                    <select
                      value={line?.herramientaId || ""}
                      onChange={(e) => handlePartNumberChange(index, e?.target?.value)}
                      disabled={!selectedCustomer || loadingHerramientas}
                      className={`w-full px-2 py-1.5 rounded border text-sm font-data bg-[var(--color-card)] text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)] disabled:opacity-60 ${
                        errors?.[index]?.partNumber ? "border-[var(--color-error)]" : "border-[var(--color-border)]"
                      }`}
                      style={{ minHeight: "36px" }}
                    >
                      <option value="">
                        {loadingHerramientas ? "Cargando..." : "Seleccionar..."}
                      </option>
                      {herramientas?.map((h) => (
                        <option key={h?.id} value={h?.id}>
                          {h?.numero_parte}
                        </option>
                      ))}
                    </select>
                    {errors?.[index]?.partNumber && (
                      <p className="font-caption text-xs text-[var(--color-error)] mt-0.5">{errors?.[index]?.partNumber}</p>
                    )}
                  </td>
                  <td className="py-2 px-2 min-w-[200px] overflow-visible">
                    <DescriptionAutocomplete
                      index={index}
                      line={line}
                      herramientas={herramientas}
                      loadingHerramientas={loadingHerramientas}
                      selectedCustomer={selectedCustomer}
                      fieldName="description"
                      onSelect={(herramienta) => handleDescriptionSelect(index, herramienta)}
                      minHeight="36px"
                    />
                  </td>
                  <td className="py-2 px-2 min-w-[200px] overflow-visible">
                    <DescriptionAutocomplete
                      index={index}
                      line={line}
                      herramientas={herramientas}
                      loadingHerramientas={loadingHerramientas}
                      selectedCustomer={selectedCustomer}
                      fieldName="description_tc"
                      onSelect={(herramienta) => handleDescriptionTCSelect(index, herramienta)}
                      minHeight="36px"
                    />
                  </td>
                  <td className="py-2 px-2 min-w-[90px]">
                    <input
                      type="number"
                      value={line?.quantity || ""}
                      onChange={(e) => handleLineChange(index, "quantity", e?.target?.value)}
                      placeholder="0"
                      min="1"
                      className={`w-full px-2 py-1.5 rounded border text-sm font-data bg-[var(--color-card)] text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)] ${
                        errors?.[index]?.quantity ? "border-[var(--color-error)]" : "border-[var(--color-border)]"
                      }`}
                      style={{ minHeight: "36px" }}
                    />
                  </td>
                  <td className="py-2 px-2 min-w-[120px]">
                    <select
                      value={line?.prioridadId || ""}
                      onChange={(e) => handleLineChange(index, "prioridadId", e?.target?.value)}
                      className={`w-full px-2 py-1.5 rounded border text-sm font-data focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)] border-[var(--color-border)] ${prioStyle?.bg} ${prioStyle?.text}`}
                      style={{ minHeight: "36px" }}
                    >
                      <option value="">Seleccionar...</option>
                      {prioridades?.map((p) => (
                        <option key={p?.id} value={p?.id}>
                          {p?.nombre}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-2 min-w-[110px]">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-caption font-medium ${estatusStyle?.bg} ${estatusStyle?.text}`}>
                      {estatusNombre}
                    </span>
                  </td>
                  <td className="py-2 px-2">
                    <button
                      onClick={() => removeLine(index)}
                      disabled={lines?.length === 1}
                      className="flex items-center justify-center w-8 h-8 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-error)] hover:bg-red-50 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label="Eliminar línea"
                    >
                      <Icon name="Trash2" size={15} color="currentColor" strokeWidth={2} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Mobile/Tablet Cards */}
      <div className="lg:hidden space-y-4">
        {lines?.map((line, index) => {
          const prioClave = getPrioridadClave(line?.prioridadId);
          const prioStyle = getPrioridadStyle(prioClave);
          const estatusClave = getEstatusClave(line?.estatusId);
          const estatusStyle = getEstatusStyle(estatusClave);
          const estatusNombre = getEstatusNombre(line?.estatusId);
          return (
            <div
              key={line?.id || index}
              className="border border-[var(--color-border)] rounded-lg p-4 bg-[var(--color-muted)]"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-data text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-card)] px-2 py-1 rounded border border-[var(--color-border)]">
                  Línea {String(index + 1)?.padStart(2, "0")}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-caption font-medium ${estatusStyle?.bg} ${estatusStyle?.text}`}>
                    {estatusNombre}
                  </span>
                  <button
                    onClick={() => removeLine(index)}
                    disabled={lines?.length === 1}
                    className="flex items-center justify-center w-8 h-8 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-error)] hover:bg-red-50 transition-all disabled:opacity-30"
                    aria-label="Eliminar línea"
                  >
                    <Icon name="Trash2" size={15} color="currentColor" strokeWidth={2} />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="font-caption text-xs text-[var(--color-text-secondary)] block mb-1">Núm. Parte *</label>
                  <select
                    value={line?.herramientaId || ""}
                    onChange={(e) => handlePartNumberChange(index, e?.target?.value)}
                    disabled={!selectedCustomer || loadingHerramientas}
                    className={`w-full px-3 py-2 rounded border text-sm font-data bg-[var(--color-card)] text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)] disabled:opacity-60 ${
                      errors?.[index]?.partNumber ? "border-[var(--color-error)]" : "border-[var(--color-border)]"
                    }`}
                    style={{ minHeight: "44px" }}
                  >
                    <option value="">
                      {loadingHerramientas ? "Cargando..." : "Seleccionar número de parte..."}
                    </option>
                    {herramientas?.map((h) => (
                      <option key={h?.id} value={h?.id}>
                        {h?.numero_parte}
                      </option>
                    ))}
                  </select>
                  {errors?.[index]?.partNumber && (
                    <p className="font-caption text-xs text-[var(--color-error)] mt-0.5">{errors?.[index]?.partNumber}</p>
                  )}
                </div>
                <div className="col-span-2">
                  <label className="font-caption text-xs text-[var(--color-text-secondary)] block mb-1">Descripción</label>
                  <DescriptionAutocomplete
                    index={index}
                    line={line}
                    herramientas={herramientas}
                    loadingHerramientas={loadingHerramientas}
                    selectedCustomer={selectedCustomer}
                    fieldName="description"
                    onSelect={(herramienta) => handleDescriptionSelect(index, herramienta)}
                    minHeight="36px"
                  />
                </div>
                <div className="col-span-2">
                  <label className="font-caption text-xs text-[var(--color-text-secondary)] block mb-1">Descripción TC</label>
                  <DescriptionAutocomplete
                    index={index}
                    line={line}
                    herramientas={herramientas}
                    loadingHerramientas={loadingHerramientas}
                    selectedCustomer={selectedCustomer}
                    fieldName="description_tc"
                    onSelect={(herramienta) => handleDescriptionTCSelect(index, herramienta)}
                    minHeight="36px"
                  />
                </div>
                <div>
                  <label className="font-caption text-xs text-[var(--color-text-secondary)] block mb-1">Cantidad *</label>
                  <input
                    type="number"
                    value={line?.quantity || ""}
                    onChange={(e) => handleLineChange(index, "quantity", e?.target?.value)}
                    placeholder="0"
                    min="1"
                    className={`w-full px-3 py-2 rounded border text-sm font-data bg-[var(--color-card)] text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)] ${
                      errors?.[index]?.quantity ? "border-[var(--color-error)]" : "border-[var(--color-border)]"
                    }`}
                    style={{ minHeight: "44px" }}
                  />
                  {errors?.[index]?.quantity && (
                    <p className="font-caption text-xs text-[var(--color-error)] mt-0.5">{errors?.[index]?.quantity}</p>
                  )}
                </div>

                <div>
                  <label className="font-caption text-xs text-[var(--color-text-secondary)] block mb-1">Prioridad</label>
                  <select
                    value={line?.prioridadId || ""}
                    onChange={(e) => handleLineChange(index, "prioridadId", e?.target?.value)}
                    className={`w-full px-3 py-2 rounded border text-sm font-data focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)] border-[var(--color-border)] ${prioStyle?.bg} ${prioStyle?.text}`}
                    style={{ minHeight: "44px" }}
                  >
                    <option value="">Seleccionar...</option>
                    {prioridades?.map((p) => (
                      <option key={p?.id} value={p?.id}>
                        {p?.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                {/*
                <div className="col-span-2">
                  <label className="font-caption text-xs text-[var(--color-text-secondary)] block mb-1">Descripción</label>
                  <DescriptionAutocomplete
                    index={index}
                    line={line}
                    herramientas={herramientas}
                    loadingHerramientas={loadingHerramientas}
                    selectedCustomer={selectedCustomer}
                    onSelect={(herramienta) => handleDescriptionSelect(index, herramienta)}
                    minHeight="44px"
                  />
                </div>
                */}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}