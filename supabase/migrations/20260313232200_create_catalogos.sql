-- ============================================================
-- CATALOGOS MIGRATION
-- Tables: cat_usuarios, cat_clientes, cat_procesos, cat_herramientas, herramienta_procesos
-- ============================================================

-- 1. TYPES
DROP TYPE IF EXISTS public.cat_usuario_rol CASCADE;
CREATE TYPE public.cat_usuario_rol AS ENUM ('Administrador', 'Operador', 'Inspector', 'Supervisor', 'Ventas');

DROP TYPE IF EXISTS public.cat_proceso_tipo CASCADE;
CREATE TYPE public.cat_proceso_tipo AS ENUM ('Interno', 'Externo');

-- 2. CORE TABLES

-- Usuarios catalog
CREATE TABLE IF NOT EXISTS public.cat_usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    rol public.cat_usuario_rol NOT NULL DEFAULT 'Operador'::public.cat_usuario_rol,
    estado BOOLEAN NOT NULL DEFAULT true,
    telefono TEXT,
    fecha_alta DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Clientes catalog
CREATE TABLE IF NOT EXISTS public.cat_clientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    rfc TEXT NOT NULL UNIQUE,
    contacto TEXT,
    email TEXT,
    telefono TEXT,
    estado BOOLEAN NOT NULL DEFAULT true,
    ciudad TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Procesos catalog
CREATE TABLE IF NOT EXISTS public.cat_procesos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    tipo public.cat_proceso_tipo NOT NULL DEFAULT 'Interno'::public.cat_proceso_tipo,
    proveedor TEXT,
    descripcion TEXT,
    estado BOOLEAN NOT NULL DEFAULT true,
    orden INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Herramientas catalog
CREATE TABLE IF NOT EXISTS public.cat_herramientas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_parte TEXT NOT NULL,
    descripcion TEXT,
    cliente_id UUID REFERENCES public.cat_clientes(id) ON DELETE SET NULL,
    estado BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Junction table: herramienta <-> proceso with order
CREATE TABLE IF NOT EXISTS public.herramienta_procesos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    herramienta_id UUID NOT NULL REFERENCES public.cat_herramientas(id) ON DELETE CASCADE,
    proceso_id UUID NOT NULL REFERENCES public.cat_procesos(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. INDEXES
CREATE INDEX IF NOT EXISTS idx_cat_usuarios_email ON public.cat_usuarios(email);
CREATE INDEX IF NOT EXISTS idx_cat_usuarios_rol ON public.cat_usuarios(rol);
CREATE INDEX IF NOT EXISTS idx_cat_clientes_rfc ON public.cat_clientes(rfc);
CREATE INDEX IF NOT EXISTS idx_cat_procesos_orden ON public.cat_procesos(orden);
CREATE INDEX IF NOT EXISTS idx_cat_herramientas_cliente_id ON public.cat_herramientas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_herramienta_procesos_herramienta_id ON public.herramienta_procesos(herramienta_id);
CREATE INDEX IF NOT EXISTS idx_herramienta_procesos_proceso_id ON public.herramienta_procesos(proceso_id);
CREATE INDEX IF NOT EXISTS idx_herramienta_procesos_orden ON public.herramienta_procesos(herramienta_id, orden);

-- Unique constraint: one proceso per herramienta
CREATE UNIQUE INDEX IF NOT EXISTS idx_herramienta_procesos_unique ON public.herramienta_procesos(herramienta_id, proceso_id);

-- 4. ENABLE RLS
ALTER TABLE public.cat_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cat_clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cat_procesos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cat_herramientas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.herramienta_procesos ENABLE ROW LEVEL SECURITY;

-- 5. RLS POLICIES (open access for catalog management)
DROP POLICY IF EXISTS "open_access_cat_usuarios" ON public.cat_usuarios;
CREATE POLICY "open_access_cat_usuarios" ON public.cat_usuarios FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "open_access_cat_clientes" ON public.cat_clientes;
CREATE POLICY "open_access_cat_clientes" ON public.cat_clientes FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "open_access_cat_procesos" ON public.cat_procesos;
CREATE POLICY "open_access_cat_procesos" ON public.cat_procesos FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "open_access_cat_herramientas" ON public.cat_herramientas;
CREATE POLICY "open_access_cat_herramientas" ON public.cat_herramientas FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "open_access_herramienta_procesos" ON public.herramienta_procesos;
CREATE POLICY "open_access_herramienta_procesos" ON public.herramienta_procesos FOR ALL TO public USING (true) WITH CHECK (true);

-- 6. MOCK DATA
DO $$
DECLARE
    u1 UUID := gen_random_uuid();
    u2 UUID := gen_random_uuid();
    u3 UUID := gen_random_uuid();
    u4 UUID := gen_random_uuid();
    u5 UUID := gen_random_uuid();
    u6 UUID := gen_random_uuid();
    u7 UUID := gen_random_uuid();

    c1 UUID := gen_random_uuid();
    c2 UUID := gen_random_uuid();
    c3 UUID := gen_random_uuid();
    c4 UUID := gen_random_uuid();
    c5 UUID := gen_random_uuid();
    c6 UUID := gen_random_uuid();

    p1 UUID := gen_random_uuid();
    p2 UUID := gen_random_uuid();
    p3 UUID := gen_random_uuid();
    p4 UUID := gen_random_uuid();
    p5 UUID := gen_random_uuid();
    p6 UUID := gen_random_uuid();
    p7 UUID := gen_random_uuid();
    p8 UUID := gen_random_uuid();
    p9 UUID := gen_random_uuid();
    p10 UUID := gen_random_uuid();

    h1 UUID := gen_random_uuid();
    h2 UUID := gen_random_uuid();
    h3 UUID := gen_random_uuid();
    h4 UUID := gen_random_uuid();
    h5 UUID := gen_random_uuid();
BEGIN
    -- USUARIOS
    INSERT INTO public.cat_usuarios (id, nombre, email, rol, estado, telefono, fecha_alta) VALUES
        (u1, 'Carlos Mendoza', 'cmendoza@neuronize.com', 'Operador', true, '664-123-4567', '2026-01-01'),
        (u2, 'Ana Rodriguez', 'arodriguez@neuronize.com', 'Inspector', true, '664-234-5678', '2026-01-15'),
        (u3, 'Luis Torres', 'ltorres@neuronize.com', 'Operador', true, '664-345-6789', '2026-01-20'),
        (u4, 'Maria Garcia', 'mgarcia@neuronize.com', 'Supervisor', true, '664-456-7890', '2026-02-05'),
        (u5, 'Roberto Sanchez', 'rsanchez@neuronize.com', 'Administrador', true, '664-567-8901', '2026-02-10'),
        (u6, 'Patricia Lopez', 'plopez@neuronize.com', 'Ventas', false, '664-678-9012', '2026-02-12'),
        (u7, 'Jorge Ramirez', 'jramirez@neuronize.com', 'Operador', true, '664-789-0123', '2026-02-18')
    ON CONFLICT (email) DO NOTHING;

    -- CLIENTES
    INSERT INTO public.cat_clientes (id, nombre, rfc, contacto, email, telefono, estado, ciudad) VALUES
        (c1, 'Metalurgica del Norte S.A.', 'MNO-920315-AB1', 'Ing. Fernando Ruiz', 'fruiz@metalurgica.com', '664-100-2000', true, 'Tijuana, B.C.'),
        (c2, 'Automotriz Bajio S.A. de C.V.', 'ABA-010820-CD2', 'Lic. Sofia Herrera', 'sherrera@autobajio.com', '477-200-3000', true, 'Leon, Gto.'),
        (c3, 'Aeroespacial Sonora S.A.', 'ASO-050610-EF3', 'Dr. Miguel Angel Vega', 'mvega@aerosonora.com', '662-300-4000', true, 'Hermosillo, Son.'),
        (c4, 'Maquinados Precision S.A.', 'MPS-110925-GH4', 'Ing. Laura Castillo', 'lcastillo@maqprecision.com', '614-400-5000', true, 'Chihuahua, Chih.'),
        (c5, 'Industrias Frontera S.A.', 'IFR-030712-IJ5', 'Sr. Arturo Dominguez', 'adominguez@indfrontera.com', '656-500-6000', false, 'Cd. Juarez, Chih.'),
        (c6, 'Componentes Electronicos MX', 'CEM-200818-KL6', 'Ing. Valentina Cruz', 'vcruz@compelec.com', '686-600-7000', true, 'Mexicali, B.C.')
    ON CONFLICT (rfc) DO NOTHING;

    -- PROCESOS
    INSERT INTO public.cat_procesos (id, nombre, tipo, proveedor, descripcion, estado, orden) VALUES
        (p1, 'Inspeccion Recibo', 'Interno', '', 'Verificacion inicial de herramientas recibidas: conteo, danos visibles, mediciones basicas.', true, 1),
        (p2, 'Marcado', 'Interno', '', 'Identificacion y grabado de numero de parte y lote en cada herramienta.', true, 2),
        (p3, 'Lavado y Limpieza', 'Interno', '', 'Limpieza ultrasonica y desengrase de herramientas antes del proceso de afilado.', true, 3),
        (p4, 'Afilado Total', 'Interno', '', 'Rectificado completo de geometria de corte en maquina CNC de 5 ejes.', true, 4),
        (p5, 'Honeado', 'Interno', '', 'Preparacion del filo de corte mediante proceso de honeado para mayor durabilidad.', true, 5),
        (p6, 'Pulido de Canales', 'Interno', '', 'Pulido de canales de evacuacion de viruta para acabado espejo.', true, 6),
        (p7, 'Recubrimiento PVD', 'Externo', 'Recubrimientos Industriales SA', 'Aplicacion de recubrimiento TiN/TiAlN por deposicion fisica de vapor.', true, 7),
        (p8, 'Empaque y Etiqueta', 'Interno', '', 'Embalaje individual con etiqueta de cliente, numero de parte y certificado de calidad.', true, 8),
        (p9, 'Entrega', 'Interno', '', 'Entrega al cliente o almacen con documentacion completa.', true, 9),
        (p10, 'Inspeccion Dimensional', 'Externo', 'Metrologia Avanzada MX', 'Medicion de geometria con CMM para certificacion dimensional.', false, 10)
    ON CONFLICT (id) DO NOTHING;

    -- HERRAMIENTAS
    INSERT INTO public.cat_herramientas (id, numero_parte, descripcion, cliente_id, estado) VALUES
        (h1, 'END-8MM-4FL', 'Fresa de punta esferica 8mm 4 flautas carburo solido', c1, true),
        (h2, 'DRL-12MM-TW', 'Broca helicoidal 12mm acero rapido HSS recubrimiento TiN', c2, true),
        (h3, 'TAP-M8-HSS', 'Macho de roscar M8 acero rapido HSS-E', c3, true),
        (h4, 'RMR-16MM-3FL', 'Escariador 16mm 3 flautas carburo solido', c1, true),
        (h5, 'INS-25MM-IC', 'Inserto de corte 25mm carburo cementado CNMG', c4, false)
    ON CONFLICT (id) DO NOTHING;

    -- HERRAMIENTA_PROCESOS (h1: END-8MM-4FL)
    INSERT INTO public.herramienta_procesos (herramienta_id, proceso_id, orden) VALUES
        (h1, p1, 1), (h1, p2, 2), (h1, p3, 3), (h1, p4, 4),
        (h1, p5, 5), (h1, p6, 6), (h1, p8, 7), (h1, p9, 8)
    ON CONFLICT (herramienta_id, proceso_id) DO NOTHING;

    -- HERRAMIENTA_PROCESOS (h2: DRL-12MM-TW)
    INSERT INTO public.herramienta_procesos (herramienta_id, proceso_id, orden) VALUES
        (h2, p1, 1), (h2, p3, 2), (h2, p4, 3),
        (h2, p5, 4), (h2, p8, 5), (h2, p9, 6)
    ON CONFLICT (herramienta_id, proceso_id) DO NOTHING;

    -- HERRAMIENTA_PROCESOS (h3: TAP-M8-HSS)
    INSERT INTO public.herramienta_procesos (herramienta_id, proceso_id, orden) VALUES
        (h3, p1, 1), (h3, p2, 2), (h3, p4, 3),
        (h3, p7, 4), (h3, p8, 5), (h3, p9, 6)
    ON CONFLICT (herramienta_id, proceso_id) DO NOTHING;

    -- HERRAMIENTA_PROCESOS (h4: RMR-16MM-3FL)
    INSERT INTO public.herramienta_procesos (herramienta_id, proceso_id, orden) VALUES
        (h4, p1, 1), (h4, p3, 2), (h4, p4, 3), (h4, p5, 4),
        (h4, p6, 5), (h4, p10, 6), (h4, p8, 7), (h4, p9, 8)
    ON CONFLICT (herramienta_id, proceso_id) DO NOTHING;

    -- HERRAMIENTA_PROCESOS (h5: INS-25MM-IC)
    INSERT INTO public.herramienta_procesos (herramienta_id, proceso_id, orden) VALUES
        (h5, p1, 1), (h5, p2, 2), (h5, p8, 3), (h5, p9, 4)
    ON CONFLICT (herramienta_id, proceso_id) DO NOTHING;

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Mock data insertion failed: %', SQLERRM;
END $$;
