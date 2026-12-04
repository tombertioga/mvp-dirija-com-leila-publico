import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { getOrCreateUserProfile, loadJornadaData } from "@/cnh/lib/cnhApi";
import { calcularProgresso } from "@/cnh/lib/jornadaLogic";
import { Loader2, LogOut, User, MapPin, Calendar, Car, Trash2, AlertTriangle } from "lucide-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Perfil() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [processo, setProcesso] = useState(null);
  const [percentualProcesso, setPercentualProcesso] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deleteFirstOpen, setDeleteFirstOpen] = useState(false);
  const [deleteFinalOpen, setDeleteFinalOpen] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const u = await base44.auth.me();
        setUser(u);
        const p = await getOrCreateUserProfile(u);
        setProfile(p);
        const jornada = await loadJornadaData();
        setProcesso(jornada.processo);
        setPercentualProcesso(jornada.processo
          ? calcularProgresso(jornada.progressos, jornada.etapas, jornada.dependencias, jornada.processo)
          : 0);
      } catch (err) {
        console.error("Falha ao carregar o perfil:", err);
        setLoadError("Não foi possível carregar seu perfil agora. Verifique sua conexão e tente novamente.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    const refresh = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
        setProfile(await getOrCreateUserProfile(currentUser));
        const jornada = await loadJornadaData();
        setProcesso(jornada.processo);
        setPercentualProcesso(jornada.processo
          ? calcularProgresso(jornada.progressos, jornada.etapas, jornada.dependencias, jornada.processo)
          : 0);
        setLoadError("");
      } catch (err) {
        setLoadError("Não foi possível atualizar seu perfil agora. Verifique sua conexão e tente novamente.");
      } finally {
        window.dispatchEvent(new CustomEvent("cnh:refresh-complete"));
      }
    };
    window.addEventListener("cnh:pull-to-refresh", refresh);
    return () => window.removeEventListener("cnh:pull-to-refresh", refresh);
  }, []);

  function handleLogout() {
    base44.auth.logout("/minha-primeira-cnh");
  }

  async function handleDeleteAccount() {
    if (deletePhrase.trim().toLocaleUpperCase("pt-BR") !== "EXCLUIR" || deletingAccount) return;
    setDeletingAccount(true);
    setDeleteError("");
    try {
      await base44.functions.invoke("deleteMyAccount", { confirmation: "EXCLUIR" });
      base44.auth.logout("/minha-primeira-cnh");
    } catch (err) {
      console.error("Falha ao excluir a conta:", err);
      setDeleteError("Não foi possível concluir a exclusão. Sua sessão continua ativa; tente novamente ou entre em contato com o suporte.");
      setDeletingAccount(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 text-center shadow-soft">
        <h1 className="font-heading text-xl font-bold text-foreground">Não foi possível carregar seu perfil</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground focus-ring">Tentar novamente</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-foreground">Perfil</h1>

      {/* Dados do usuário */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex items-center gap-4">
          {profile?.foto ? (
            <img
              src={profile.foto}
              alt={profile.nome}
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <User className="h-7 w-7 text-primary" strokeWidth={1.8} />
            </div>
          )}
          <div className="min-w-0">
            <p className="font-heading text-lg font-semibold text-foreground">
              {profile?.nome || user?.full_name || "Usuário"}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {profile?.email || user?.email}
            </p>
          </div>
        </div>
      </div>

      {/* Jornada atual */}
      {processo ? (
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Jornada atual
          </h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3">
              <Car className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <div>
                <p className="text-sm text-muted-foreground">Categoria</p>
                <p className="font-medium text-foreground">
                  {processo.categoria_codigo || "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <div>
                <p className="text-sm text-muted-foreground">Estado</p>
                <p className="font-medium text-foreground">{processo.estado}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <div>
                <p className="text-sm text-muted-foreground">Início da jornada</p>
                <p className="font-medium text-foreground">
                  {processo.data_inicio_jornada
                    ? new Date(processo.data_inicio_jornada + "T00:00:00").toLocaleDateString("pt-BR")
                    : "—"}
                </p>
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Progresso</p>
                <p className="font-heading font-bold text-primary">
                  {percentualProcesso}%
                </p>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${percentualProcesso}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-6 text-center">
          <p className="text-muted-foreground">Você ainda não iniciou uma jornada.</p>
          <button
            onClick={() => navigate("/minha-primeira-cnh/onboarding")}
            className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary px-6 font-heading font-semibold text-primary-foreground hover:bg-primary/90 focus-ring"
          >
            Iniciar jornada
          </button>
        </div>
      )}

      {/* Ações da conta */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 font-medium text-foreground hover:bg-muted focus-ring"
        >
          <LogOut className="h-5 w-5" />
          Sair
        </button>
        <button
          type="button"
          onClick={() => { setDeleteError(""); setDeleteFirstOpen(true); }}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-destructive/40 bg-destructive/5 px-6 font-medium text-destructive hover:bg-destructive/10 focus-ring"
        >
          <Trash2 className="h-5 w-5" />
          Excluir minha conta
        </button>
      </div>

      <AlertDialog open={deleteFirstOpen} onOpenChange={setDeleteFirstOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              Excluir sua conta?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é permanente. O acesso será encerrado e os dados pessoais da sua área Minha Primeira CNH serão removidos. Não será possível recuperar a conta por este aplicativo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingAccount}>Cancelar</AlertDialogCancel>
            <button
              type="button"
              onClick={() => { setDeleteFirstOpen(false); setDeleteFinalOpen(true); }}
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90 focus-ring"
            >
              Continuar
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteFinalOpen} onOpenChange={(open) => {
        if (!deletingAccount) {
          setDeleteFinalOpen(open);
          if (!open) setDeletePhrase("");
        }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmação final</AlertDialogTitle>
            <AlertDialogDescription>
              Para confirmar a exclusão definitiva da conta de <strong>{user?.email}</strong>, digite <strong>EXCLUIR</strong> abaixo. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label htmlFor="delete-account-confirmation" className="text-sm font-medium text-foreground">
            Digite EXCLUIR
          </label>
          <input
            id="delete-account-confirmation"
            autoComplete="off"
            value={deletePhrase}
            onChange={(event) => setDeletePhrase(event.target.value)}
            disabled={deletingAccount}
            className="min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingAccount}>Cancelar</AlertDialogCancel>
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={deletingAccount || deletePhrase.trim().toLocaleUpperCase("pt-BR") !== "EXCLUIR"}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50 focus-ring"
            >
              {deletingAccount && <Loader2 className="h-4 w-4 animate-spin" />}
              {deletingAccount ? "Excluindo..." : "Excluir definitivamente"}
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}