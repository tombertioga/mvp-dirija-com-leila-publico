import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import BrandLoader from "@/components/leila/BrandLoader";

/**
 * AdminRoute — só permite acesso a administradores.
 * Se não autenticado, redireciona para o login (com retorno à URL atual).
 * Se autenticado mas não admin, mostra tela de acesso restrito.
 */
export default function AdminRoute() {
  const { isAuthenticated, isLoadingAuth, authChecked, user, authError, navigateToLogin } = useAuth();

  useEffect(() => {
    if (authChecked && !isLoadingAuth && (authError || !isAuthenticated)) {
      navigateToLogin();
    }
  }, [authChecked, isLoadingAuth, authError, isAuthenticated, navigateToLogin]);

  if (isLoadingAuth || !authChecked) return <BrandLoader />;
  if (authError || !isAuthenticated) return <BrandLoader />;

  if (user?.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-6 text-center">
        <div className="max-w-md">
          <h1 className="font-heading text-2xl font-semibold text-petrol">Acesso restrito</h1>
          <p className="mt-3 text-muted-foreground">
            Esta área é exclusiva da administração do site.
          </p>
          <a
            href="/"
            className="mt-6 inline-flex min-h-[48px] items-center rounded-full bg-primary px-6 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao site
          </a>
        </div>
      </div>
    );
  }

  return <Outlet />;
}