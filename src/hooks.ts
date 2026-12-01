import { useEffect, useState } from "react";

// Thème commun aux outils de gharel.github.io : système, clair, sombre
export type Theme = "light" | "dark" | null;
const CLE_THEME = "skazy-outils:theme";

const lireTheme = (): Theme => {
	try {
		const t = JSON.parse(localStorage.getItem(CLE_THEME) ?? "null");
		return t === "light" || t === "dark" ? t : null;
	} catch {
		return null;
	}
};

export function useTheme() {
	const [theme, setTheme] = useState<Theme>(lireTheme);
	useEffect(() => {
		const racine = document.documentElement;
		if (theme) racine.dataset.theme = theme;
		else delete racine.dataset.theme;
		const fond = theme === "dark" ? "#0a0a0a" : theme === "light" ? "#ffffff" : null;
		document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m, i) => {
			m.content = fond ?? (i === 0 ? "#ffffff" : "#0a0a0a");
		});
	}, [theme]);
	useEffect(() => {
		const relire = () => setTheme(lireTheme());
		const surStockage = (e: StorageEvent) => {
			if (e.key === CLE_THEME || e.key === null) relire();
		};
		const surRetour = (e: PageTransitionEvent) => {
			if (e.persisted) relire();
		};
		addEventListener("storage", surStockage);
		addEventListener("pageshow", surRetour);
		return () => {
			removeEventListener("storage", surStockage);
			removeEventListener("pageshow", surRetour);
		};
	}, []);
	const changer = () => {
		const suivant: Theme = theme === null ? "light" : theme === "light" ? "dark" : null;
		try {
			if (suivant) localStorage.setItem(CLE_THEME, JSON.stringify(suivant));
			else localStorage.removeItem(CLE_THEME);
		} catch {
			// Stockage interdit : le thème vaut pour cette visite.
		}
		setTheme(suivant);
	};
	return [theme, changer] as const;
}

/** L'heure qui passe : rafraîchie toutes les 30 s et au retour sur l'onglet. */
export function useMaintenant() {
	const [maintenant, setMaintenant] = useState(() => Date.now());
	useEffect(() => {
		const rafraichir = () => setMaintenant(Date.now());
		const minuterie = setInterval(rafraichir, 30_000);
		const surVisibilite = () => {
			if (document.visibilityState === "visible") rafraichir();
		};
		document.addEventListener("visibilitychange", surVisibilite);
		addEventListener("pageshow", rafraichir);
		return () => {
			clearInterval(minuterie);
			document.removeEventListener("visibilitychange", surVisibilite);
			removeEventListener("pageshow", rafraichir);
		};
	}, []);
	return [maintenant, () => setMaintenant(Date.now())] as const;
}

// Invite d'installation (Chrome, Edge, Android) : le bouton « Installer » n'apparaît que quand elle existe.
interface InviteInstallation extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function useInstallation() {
	const [invite, setInvite] = useState<InviteInstallation | null>(null);
	useEffect(() => {
		const surInvite = (e: Event) => {
			e.preventDefault();
			setInvite(e as InviteInstallation);
		};
		const surInstallee = () => setInvite(null);
		addEventListener("beforeinstallprompt", surInvite);
		addEventListener("appinstalled", surInstallee);
		return () => {
			removeEventListener("beforeinstallprompt", surInvite);
			removeEventListener("appinstalled", surInstallee);
		};
	}, []);
	const installer = invite
		? async () => {
				await invite.prompt();
				await invite.userChoice;
				setInvite(null);
			}
		: null;
	return installer;
}
