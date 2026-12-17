import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { simulationApi } from "../api/simulation.api";
const refresh = () => Promise.all([mutate("/simulation"), mutate("/simulation/history")]);
export const useSimulationStatus = () => useSWR("/simulation", simulationApi.status);
export const useSimulationHistory = () => useSWR("/simulation/history", simulationApi.history);
export const useStartSimulation = () => useSWRMutation("/simulation/start", (_key, { arg }: { arg: { studentId: string; at: string } }) => simulationApi.start(arg.studentId, arg.at), { onSuccess: refresh });
export const useAdvanceSimulation = () => useSWRMutation("/simulation/advance", (_key, { arg }: { arg: number }) => simulationApi.advance(arg), { onSuccess: refresh });
export const useSimulationLifecycle = () => useSWRMutation("/simulation/lifecycle", (_key, { arg }: { arg: "pause" | "resume" | "reset" }) => simulationApi[arg](), { onSuccess: refresh });
