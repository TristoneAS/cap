import ProcesosAreasPokaYokeConfig from "@/app/components/procesos/ProcesosAreasPokaYokeConfig";
import RequireCapAccess from "@/app/components/RequireCapAccess";

export default function ProcesosAreasPokaYokePage() {
  return (
    <RequireCapAccess>
      <ProcesosAreasPokaYokeConfig />
    </RequireCapAccess>
  );
}