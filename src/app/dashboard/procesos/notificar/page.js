import ProcesosNotificarCatalog from "@/app/components/procesos/ProcesosNotificarCatalog";
import RequireCapAccess from "@/app/components/RequireCapAccess";

export default function ProcesosNotificarPage() {
  return (
    <RequireCapAccess>
      <ProcesosNotificarCatalog />
    </RequireCapAccess>
  );
}