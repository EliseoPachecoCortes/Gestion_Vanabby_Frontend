/* ===== Datos de ejemplo compartidos =====
   Los pedidos de ejemplo los usan Pedidos y Producción (comandas del día). */
const DatosDemo = {
  pedidos: [
    { id: "PED-20", clienteId: 1, fecha: "2026-10-16", hora: "14:30", modalidad: "A domicilio", estado: "Entregado", prioridad: "Urgente", items: [{ pid: 1, cant: 1 }, { pid: 2, cant: 2 }] },
    { id: "PED-21", clienteId: 2, fecha: "2026-10-15", hora: "11:00", modalidad: "A domicilio", estado: "En reparto", prioridad: "Urgente", items: [{ pid: 3, cant: 1 }] },
    { id: "PED-23", clienteId: 3, fecha: "2026-10-15", hora: "16:00", modalidad: "Recoger en tienda", estado: "En preparación", prioridad: "Normal", items: [{ pid: 2, cant: 2 }] },
    { id: "PED-24", clienteId: 4, fecha: "2026-10-16", hora: "10:00", modalidad: "A domicilio", estado: "Entregado", prioridad: "Urgente", items: [{ pid: 1, cant: 1 }] },
    { id: "PED-25", clienteId: 1, fecha: "2026-10-14", hora: "09:30", modalidad: "A domicilio", estado: "Entregado", prioridad: "Urgente", items: [{ pid: 1, cant: 1 }] },
    { id: "PED-26", clienteId: 1, fecha: "2026-10-15", hora: "13:00", modalidad: "A domicilio", estado: "Pendiente", prioridad: "No urgente", items: [{ pid: 2, cant: 2 }] },
    { id: "PED-27", clienteId: 1, fecha: "2026-10-17", hora: "12:00", modalidad: "A domicilio", estado: "En preparación", prioridad: "Normal", items: [{ pid: 1, cant: 1 }] },
  ],
};
