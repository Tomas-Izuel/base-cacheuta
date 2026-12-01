import { listAccounts } from "@/controllers/settings.controller";
import { AccountsView } from "@/views/settings/accounts-view";

export const metadata = { title: "Cuentas" };

export default async function AccountsPage() {
  return <AccountsView accounts={await listAccounts()} />;
}
