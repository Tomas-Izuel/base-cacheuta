export { cn } from "cn"

/** Sin tildes ni mayúsculas, para comparar nombres: "jose" encuentra a "José". */
export const foldText = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
