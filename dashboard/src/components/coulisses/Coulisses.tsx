import type { EnergyPrices } from "../../lib/types";
import { AlgoGrid } from "./AlgoGrid";
import { PipelineFlow } from "./PipelineFlow";
import { TechStack } from "./TechStack";

/** Section « Sous le capot », chargée à la demande (logos simple-icons et visualisations hors du JS initial). */
export default function Coulisses({ data }: { data: EnergyPrices }) {
  return (
    <div className="grid gap-10">
      <PipelineFlow />
      <TechStack />
      <AlgoGrid data={data} />
    </div>
  );
}
