import { useEffect, useMemo, useRef, useState } from 'react';
import {
  IconPlus, IconMinus, IconArrowsLeftRight, IconChevronLeft, IconChevronRight,
  IconSearch, IconTrash, IconX, IconCheck,
} from '@tabler/icons-react';
import { supabase } from '../../lib/supabase';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../hooks/useToast';
import { Skeleton, ErrorState } from '../../components/states';
import { montant, lireMontant } from './montant';

// Mon argent — les OPÉRATIONS (01/12).
//
// Beau, 01/12 : « c'est pas user friendly pour ajouter une dépense, c'est dur
// supprimer, ajouter un compte, follow up ». Jusqu'ici Mon argent ne savait
// que des lignes de budget par mois. Ici : chaque dépense datée, ajoutée en
// trois gestes (montant, catégorie, valider), et le suivi du mois.
//
// Règles de lecture :
// * `amount` est signé (négatif = sortie). Ce qu'on tape est toujours positif ;
//   le bouton choisi (Dépense / Entrée) donne le signe.
// * Un VIREMENT entre deux de mes comptes bouge les soldes mais n'est ni une
//   dépense ni une entrée : il est exclu des totaux du mois.
// * Aucune conversion de monnaie (même règle que tout Mon argent).

// Les catégories proposées d'abord. Ce sont celles du tableau de Beau ; les
// catégories déjà utilisées par la personne passent devant (voir `chips`).
const CATS_FR = [
  'Courses', 'Restaurants et snacks', 'Cantine et repas au travail', 'Transport',
  'Abonnements (TV, tél., apps)', 'Shopping et vêtements', 'Santé', 'Sorties et loisirs',
  'Envois à des proches', 'Banque et assurances', 'Logement', 'Autres',
];
const CATS_EN = [
  'Groceries', 'Eating out', 'Transport', 'Subscriptions', 'Shopping', 'Health',
  'Leisure', 'Family support', 'Bank fees', 'Housing', 'Other',
];
const REVENUS_FR = ['Salaire', 'Reçu d’un proche', 'Remboursement', 'Autres'];
const REVENUS_EN = ['Salary', 'From family', 'Refund', 'Other'];

const iso = (d) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const debutMois = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const ajouterMois = (d, k) => new Date(d.getFullYear(), d.getMonth() + k, 1);

// Le dernier compte choisi revient par défaut : la plupart des dépenses du
// jour partent de la même carte. Simple confort, rien d'important dedans.
const CLE_COMPTE = 'finjaro.money.dernierCompte';
const lireDernier = () => { try { return localStorage.getItem(CLE_COMPTE) || ''; } catch { return ''; } };
const garderDernier = (id) => { try { localStorage.setItem(CLE_COMPTE, id); } catch { /* rien */ } };

export default function Operations({ devise, comptes, lang, t, userId, onDone }) {
  const [mois, setMois] = useState(() => debutMois(new Date()));
  const [n, setN] = useState(0);
  const [saisie, setSaisie] = useState(null); // 'expense' | 'income' | 'transfer' | null
  const [filtre, setFiltre] = useState('all');
  const [compteFiltre, setCompteFiltre] = useState('');
  const [q, setQ] = useState('');
  const [qDiffere, setQDiffere] = useState('');
  useEffect(() => { const id = setTimeout(() => setQDiffere(q.trim()), 300); return () => clearTimeout(id); }, [q]);

  const relire = () => { setN((x) => x + 1); onDone?.(); };
  const nomCompte = useMemo(() => Object.fromEntries(comptes.map((c) => [c.id, c.name])), [comptes]);

  // Le mois affiché + le mois d'avant (pour « par rapport à novembre »).
  // Une recherche, elle, parcourt TOUT l'historique : « Netflix, c'était
  // quand ? » ne se demande pas mois par mois.
  const { data, loading, error } = useAsync(async () => {
    const champs = 'id, account_id, date, amount, kind, category, label, counterparty, note, source';
    if (qDiffere) {
      const motif = `%${qDiffere.replace(/[%_,()]/g, ' ')}%`;
      const r = await supabase.from('money_transactions').select(champs)
        .eq('user_id', userId)
        .or(`label.ilike.${motif},category.ilike.${motif},counterparty.ilike.${motif},note.ilike.${motif}`)
        .order('date', { ascending: false }).order('created_at', { ascending: false })
        .limit(300);
      if (r.error) throw r.error;
      return { lignes: r.data || [], avant: [], recherche: true };
    }
    // Le mois en cours se compare au MÊME nombre de jours du mois d'avant :
    // le 1er décembre, 8 € contre tout novembre ferait « -100 % » pour rien.
    const auj = new Date();
    const finAvant = iso(mois) === iso(debutMois(auj))
      ? new Date(mois.getFullYear(), mois.getMonth() - 1, Math.min(auj.getDate() + 1, new Date(mois.getFullYear(), mois.getMonth(), 0).getDate() + 1))
      : mois;
    const [cur, prev] = await Promise.all([
      supabase.from('money_transactions').select(champs)
        .eq('user_id', userId)
        .gte('date', iso(mois)).lt('date', iso(ajouterMois(mois, 1)))
        .order('date', { ascending: false }).order('created_at', { ascending: false })
        .limit(1000),
      supabase.from('money_transactions').select('amount, kind')
        .eq('user_id', userId)
        .gte('date', iso(ajouterMois(mois, -1))).lt('date', iso(finAvant))
        .limit(1000),
    ]);
    if (cur.error) throw cur.error;
    return { lignes: cur.data || [], avant: prev.data || [], recherche: false };
  }, [userId, mois.getTime(), n, qDiffere]);

  const lignes = useMemo(() => (data?.lignes || []).filter((l) =>
    (filtre === 'all' || l.kind === filtre) && (!compteFiltre || l.account_id === compteFiltre)
  ), [data, filtre, compteFiltre]);

  // Totaux du mois : virements exclus, et le filtre de COMPTE appliqué (on
  // veut pouvoir dire « combien j'ai dépensé avec Revolut »).
  const resume = useMemo(() => {
    const base = (data?.lignes || []).filter((l) => !compteFiltre || l.account_id === compteFiltre);
    const sorti = -base.filter((l) => l.kind === 'expense').reduce((s, l) => s + Number(l.amount), 0);
    const entre = base.filter((l) => l.kind === 'income').reduce((s, l) => s + Number(l.amount), 0);
    const sortiAvant = -(data?.avant || []).filter((l) => l.kind === 'expense').reduce((s, l) => s + Number(l.amount), 0);
    const parCat = {};
    base.filter((l) => l.kind === 'expense').forEach((l) => {
      const k = l.category || t('money.ops.noCategory', 'Sans catégorie');
      parCat[k] = (parCat[k] || 0) - Number(l.amount);
    });
    const top = Object.entries(parCat).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { sorti, entre, sortiAvant, top };
  }, [data, compteFiltre, t]);

  const jours = useMemo(() => {
    const g = new Map();
    lignes.forEach((l) => { if (!g.has(l.date)) g.set(l.date, []); g.get(l.date).push(l); });
    return [...g.entries()];
  }, [lignes]);

  const nomMois = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(mois);
  const nomMoisAvant = new Intl.DateTimeFormat(lang, { month: 'long' }).format(ajouterMois(mois, -1));
  const estCeMois = iso(mois) === iso(debutMois(new Date()));
  const fr = lang.startsWith('fr');

  const chips = useMemo(() => {
    const base = saisie === 'income' ? (fr ? REVENUS_FR : REVENUS_EN) : (fr ? CATS_FR : CATS_EN);
    const vues = {};
    (data?.lignes || []).filter((l) => l.kind === saisie && l.category).forEach((l) => { vues[l.category] = (vues[l.category] || 0) + 1; });
    const usuelles = Object.entries(vues).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    return [...new Set([...usuelles, ...base])].slice(0, 14);
  }, [data, saisie, fr]);

  const ecart = resume.sortiAvant > 0 ? (resume.sorti - resume.sortiAvant) / resume.sortiAvant : null;

  return (
    <div>
      {/* Trois boutons, toujours en haut : c'est le geste du soir. */}
      <div className="grid grid-cols-3 gap-2">
        <BoutonSaisie actif={saisie === 'expense'} onClick={() => setSaisie(saisie === 'expense' ? null : 'expense')}
          Icone={IconMinus} label={t('money.ops.addExpense', 'Dépense')} ton="danger" />
        <BoutonSaisie actif={saisie === 'income'} onClick={() => setSaisie(saisie === 'income' ? null : 'income')}
          Icone={IconPlus} label={t('money.ops.addIncome', 'Entrée')} ton="success" />
        <BoutonSaisie actif={saisie === 'transfer'} onClick={() => setSaisie(saisie === 'transfer' ? null : 'transfer')}
          Icone={IconArrowsLeftRight} label={t('money.ops.addTransfer', 'Virement')} ton="accent" />
      </div>

      {saisie && (
        <Saisie key={saisie} genre={saisie} comptes={comptes} chips={chips} devise={devise} lang={lang} t={t}
          userId={userId} onClose={() => setSaisie(null)} onSaved={relire} />
      )}

      {/* Le mois : flèches, puis ce qui est sorti / entré. */}
      {!data?.recherche && (
        <div className="mt-5 rounded-[20px] border border-money-line bg-money-card p-4">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setMois(ajouterMois(mois, -1))} aria-label={t('money.ops.prevMonth', 'Mois précédent')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-money-line text-money-muted">
              <IconChevronLeft size={18} />
            </button>
            <p className="text-body font-semibold capitalize text-money-ink">{nomMois}</p>
            <button type="button" onClick={() => setMois(ajouterMois(mois, 1))} disabled={estCeMois} aria-label={t('money.ops.nextMonth', 'Mois suivant')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-money-line text-money-muted disabled:opacity-30">
              <IconChevronRight size={18} />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-caption text-money-muted">{t('money.spent')}</p>
              <p className="text-[26px] font-bold leading-tight text-money-ink tabular-nums">{montant(resume.sorti, lang, devise)}</p>
              {ecart !== null && (
                <p className={`text-caption ${ecart > 0 ? 'text-money-danger' : 'text-money-success'}`}>
                  {ecart > 0 ? '▲' : '▼'} {Math.abs(Math.round(ecart * 100))} % {t('money.ops.vs', 'vs')} {nomMoisAvant}{estCeMois ? ` ${t('money.ops.sameDays', 'à la même date')}` : ''}
                </p>
              )}
            </div>
            <div>
              <p className="text-caption text-money-muted">{t('money.income')}</p>
              <p className="text-[26px] font-bold leading-tight text-money-ink tabular-nums">{montant(resume.entre, lang, devise)}</p>
              <p className="text-caption text-money-muted">
                {t('money.ops.balance', 'Reste')} {montant(resume.entre - resume.sorti, lang, devise)}
              </p>
            </div>
          </div>
          {resume.top.length > 0 && (
            <ul className="mt-4 space-y-2">
              {resume.top.map(([cat, v]) => (
                <li key={cat}>
                  <button type="button" onClick={() => setQ(cat)} className="w-full text-left">
                    <div className="flex justify-between gap-2 text-caption">
                      <span className="truncate text-money-ink">{cat}</span>
                      <span className="shrink-0 tabular-nums text-money-muted">{montant(v, lang, devise)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-money-line">
                      <div className="h-full rounded-full bg-money-accent" style={{ width: `${Math.max(3, (v / resume.top[0][1]) * 100)}%` }} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Recherche et filtres */}
      <div className="mt-4 flex items-center gap-2 rounded-card border border-money-line bg-money-card px-3">
        <IconSearch size={16} className="shrink-0 text-money-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('money.ops.search', 'Chercher (Netflix, Courses…) dans tout l’historique')}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-body text-money-ink placeholder:text-money-muted focus:outline-none" />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label={t('common.cancel')} className="p-1 text-money-muted"><IconX size={16} /></button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[['all', t('money.ops.all', 'Tout')], ['expense', t('money.ops.expenses', 'Dépenses')], ['income', t('money.ops.incomes', 'Entrées')], ['transfer', t('money.ops.transfers', 'Virements')]].map(([k, l]) => (
          <Puce key={k} actif={filtre === k} onClick={() => setFiltre(k)}>{l}</Puce>
        ))}
        <select value={compteFiltre} onChange={(e) => setCompteFiltre(e.target.value)} aria-label={t('money.ops.account', 'Compte')}
          className="rounded-full border border-money-line bg-money-card px-3 py-1 text-caption text-money-ink">
          <option value="">{t('money.ops.allAccounts', 'Tous les comptes')}</option>
          {comptes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* La liste, jour par jour */}
      {loading && !data ? (
        <Skeleton className="mt-4 h-40 w-full" />
      ) : error && !data ? (
        <ErrorState onRetry={() => setN((x) => x + 1)} />
      ) : jours.length === 0 ? (
        <p className="mt-8 text-center text-body text-money-muted">
          {qDiffere ? t('money.ops.noResult', 'Rien trouvé.') : t('money.ops.empty', 'Aucune opération ce mois-ci. Touche « Dépense » pour noter la première.')}
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {data?.recherche && (
            <p className="text-caption text-money-muted">
              {t('money.ops.found', '{{count}} opérations trouvées', { count: lignes.length })}
              {' · '}{montant(lignes.filter((l) => l.kind !== 'transfer').reduce((s, l) => s + Number(l.amount), 0), lang, devise)}
            </p>
          )}
          {jours.map(([jour, ls]) => {
            const net = ls.filter((l) => l.kind !== 'transfer').reduce((s, l) => s + Number(l.amount), 0);
            return (
              <section key={jour}>
                <div className="mb-1 flex justify-between px-1 text-caption text-money-muted">
                  <span className="capitalize">{new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', ...(data?.recherche ? { year: 'numeric' } : {}) }).format(new Date(`${jour}T12:00:00`))}</span>
                  <span className="tabular-nums">{net !== 0 && montant(net, lang, devise)}</span>
                </div>
                <ul className="divide-y divide-money-line overflow-hidden rounded-card border border-money-line bg-money-card">
                  {ls.map((l) => (
                    <Ligne key={l.id} l={l} compte={nomCompte[l.account_id]} comptes={comptes} chips={chips}
                      devise={devise} lang={lang} t={t} onSaved={relire} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BoutonSaisie({ actif, onClick, Icone, label, ton }) {
  const couleurs = {
    danger: actif ? 'bg-money-danger text-money-bg' : 'text-money-danger',
    success: actif ? 'bg-money-success text-money-bg' : 'text-money-success',
    accent: actif ? 'bg-money-accent text-white' : 'text-money-accent-text',
  };
  return (
    <button type="button" onClick={onClick} aria-pressed={actif}
      className={`flex flex-col items-center gap-1 rounded-card border border-money-line bg-money-card py-3 text-caption font-semibold ${couleurs[ton]}`}>
      <Icone size={20} stroke={2} />
      {label}
    </button>
  );
}

function Puce({ actif, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={actif}
      className={`rounded-full border px-3 py-1 text-caption ${actif ? 'border-money-accent bg-money-accent/15 text-money-accent-text' : 'border-money-line text-money-muted'}`}>
      {children}
    </button>
  );
}

const champ = 'w-full rounded-card border border-money-line bg-money-bg px-3 py-2 text-body text-money-ink focus:border-money-accent focus:outline-none';

// Le formulaire d'ajout. Montant d'abord (clavier numérique ouvert tout de
// suite), puis une catégorie d'un toucher, puis Valider. Le reste (compte,
// date, libellé) est prérempli et se change si besoin.
function Saisie({ genre, comptes, chips, devise, lang, t, userId, onClose, onSaved }) {
  const toast = useToast();
  const dernier = lireDernier();
  const defaut = comptes.some((c) => c.id === dernier) ? dernier : (comptes[0]?.id || '');
  const [valeur, setValeur] = useState('');
  const [cat, setCat] = useState('');
  const [compte, setCompte] = useState(defaut);
  const [vers, setVers] = useState(comptes.find((c) => c.id !== defaut)?.id || '');
  const [date, setDate] = useState(iso(new Date()));
  const [libelle, setLibelle] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);

  const v = lireMontant(valeur);
  const ok = Number.isFinite(v) && v > 0 && (genre !== 'transfer' ? !!cat : (compte && vers && compte !== vers));

  async function valider() {
    if (!ok) return;
    setEnvoi(true);
    try {
      const a = Math.abs(v);
      let lignes;
      if (genre === 'transfer') {
        const de = comptes.find((c) => c.id === compte)?.name || '';
        const a2 = comptes.find((c) => c.id === vers)?.name || '';
        lignes = [
          { user_id: userId, account_id: compte, date, amount: -a, kind: 'transfer', category: t('money.ops.internal', 'Virement interne'), label: libelle.trim() || `→ ${a2}`, counterparty: a2, source: 'manual' },
          { user_id: userId, account_id: vers, date, amount: a, kind: 'transfer', category: t('money.ops.internal', 'Virement interne'), label: libelle.trim() || `← ${de}`, counterparty: de, source: 'manual' },
        ];
      } else {
        lignes = [{
          user_id: userId, account_id: compte || null, date,
          amount: genre === 'expense' ? -a : a, kind: genre, category: cat,
          label: libelle.trim() || cat, source: 'manual',
        }];
      }
      const { error } = await supabase.from('money_transactions').insert(lignes);
      if (error) throw error;
      if (compte) garderDernier(compte);
      toast.success?.(t('money.ops.saved', 'C’est noté : {{amount}}', { amount: montant(genre === 'expense' ? -a : a, lang, devise) }));
      // On garde le formulaire ouvert, vidé : le soir on en note souvent plusieurs.
      setValeur(''); setCat(''); setLibelle('');
      ref.current?.focus();
      onSaved();
    } catch (e) { toast.error(e.message || t('errors.generic')); }
    finally { setEnvoi(false); }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); valider(); }}
      className="mt-3 space-y-3 rounded-card border border-money-line bg-money-card p-3">
      <div className="flex items-center gap-2">
        <input ref={ref} inputMode="decimal" value={valeur} onChange={(e) => setValeur(e.target.value)}
          placeholder="0,00" aria-label={t('money.addAmount')}
          className="min-w-0 flex-1 bg-transparent text-[34px] font-bold text-money-ink placeholder:text-money-line focus:outline-none tabular-nums" />
        <span className="text-body text-money-muted">{devise}</span>
        <button type="button" onClick={onClose} aria-label={t('common.cancel')} className="p-1 text-money-muted"><IconX size={18} /></button>
      </div>

      {genre !== 'transfer' ? (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => <Puce key={c} actif={cat === c} onClick={() => setCat(cat === c ? '' : c)}>{c}</Puce>)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-caption text-money-muted">{t('money.ops.from', 'De')}
            <select value={compte} onChange={(e) => setCompte(e.target.value)} className={`mt-1 ${champ}`}>
              {comptes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="text-caption text-money-muted">{t('money.ops.to', 'Vers')}
            <select value={vers} onChange={(e) => setVers(e.target.value)} className={`mt-1 ${champ}`}>
              {comptes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {genre !== 'transfer' && (
          <label className="text-caption text-money-muted">{t('money.ops.account', 'Compte')}
            <select value={compte} onChange={(e) => setCompte(e.target.value)} className={`mt-1 ${champ}`}>
              <option value="">—</option>
              {comptes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
        <label className="text-caption text-money-muted">{t('money.ops.date', 'Date')}
          <input type="date" value={date} max={iso(new Date())} onChange={(e) => setDate(e.target.value)} className={`mt-1 ${champ}`} />
        </label>
      </div>
      <input value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder={t('money.ops.labelHint', 'Détail (facultatif) : traiteur, Netflix…')}
        className={champ} />

      <button type="submit" disabled={!ok || envoi}
        className="flex w-full items-center justify-center gap-2 rounded-card bg-money-accent py-3 text-body font-semibold text-white disabled:opacity-40">
        <IconCheck size={18} /> {envoi ? '…' : t('money.ops.save', 'Noter')}
      </button>
      {genre !== 'transfer' && !cat && Number.isFinite(v) && v > 0 && (
        <p className="text-center text-caption text-money-muted">{t('money.ops.pickCategory', 'Choisis une catégorie.')}</p>
      )}
    </form>
  );
}

// Une opération. Un toucher l'ouvre pour la corriger ; la corbeille demande
// une confirmation DANS la ligne (pas de fenêtre qui surgit).
function Ligne({ l, compte, comptes, chips, devise, lang, t, onSaved }) {
  const toast = useToast();
  const [ouvert, setOuvert] = useState(false);
  const [confirme, setConfirme] = useState(false);
  const [valeur, setValeur] = useState(String(Math.abs(Number(l.amount))).replace('.', lang.startsWith('fr') ? ',' : '.'));
  const [cat, setCat] = useState(l.category || '');
  const [libelle, setLibelle] = useState(l.label || '');
  const [date, setDate] = useState(l.date);
  const [cpt, setCpt] = useState(l.account_id || '');
  const [envoi, setEnvoi] = useState(false);
  const signe = Number(l.amount) < 0 ? -1 : 1;

  async function enregistrer() {
    const v = lireMontant(valeur);
    if (!Number.isFinite(v) || v <= 0) return;
    setEnvoi(true);
    try {
      const { error } = await supabase.from('money_transactions')
        .update({ amount: signe * Math.abs(v), category: cat || null, label: libelle.trim(), date, account_id: cpt || null })
        .eq('id', l.id);
      if (error) throw error;
      setOuvert(false); onSaved();
    } catch (e) { toast.error(e.message || t('errors.generic')); }
    finally { setEnvoi(false); }
  }

  async function supprimer() {
    setEnvoi(true);
    try {
      const { error } = await supabase.from('money_transactions').delete().eq('id', l.id);
      if (error) throw error;
      onSaved();
    } catch (e) { toast.error(e.message || t('errors.generic')); setEnvoi(false); }
  }

  const couleur = l.kind === 'transfer' ? 'text-money-muted' : signe > 0 ? 'text-money-success' : 'text-money-ink';
  const titre = l.label || l.counterparty || l.category || '—';

  return (
    <li>
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body text-money-ink">{titre}</span>
          <span className="block truncate text-caption text-money-muted">
            {[l.category !== titre ? l.category : null, compte].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className={`shrink-0 text-body font-semibold tabular-nums ${couleur}`}>
          {signe > 0 && l.kind !== 'transfer' ? '+' : ''}{montant(l.amount, lang, devise)}
        </span>
      </button>
      {ouvert && (
        <div className="space-y-2 border-t border-money-line bg-money-bg/40 p-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-caption text-money-muted">{t('money.addAmount')}
              <input inputMode="decimal" value={valeur} onChange={(e) => setValeur(e.target.value)} className={`mt-1 ${champ}`} />
            </label>
            <label className="text-caption text-money-muted">{t('money.ops.date', 'Date')}
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`mt-1 ${champ}`} />
            </label>
          </div>
          <input value={libelle} onChange={(e) => setLibelle(e.target.value)} aria-label={t('money.ops.label', 'Détail')} className={champ} />
          {l.kind !== 'transfer' && (
            <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('money.category')} className={champ}>
              {[...new Set([cat, ...chips].filter(Boolean))].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          <select value={cpt} onChange={(e) => setCpt(e.target.value)} aria-label={t('money.ops.account', 'Compte')} className={champ}>
            <option value="">—</option>
            {comptes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <button type="button" onClick={enregistrer} disabled={envoi}
              className="flex-1 rounded-card bg-money-accent py-2 text-body font-semibold text-white disabled:opacity-40">
              {t('common.save')}
            </button>
            {!confirme ? (
              <button type="button" onClick={() => setConfirme(true)} aria-label={t('money.ops.delete', 'Supprimer')}
                className="flex h-10 w-10 items-center justify-center rounded-card border border-money-line text-money-danger">
                <IconTrash size={18} />
              </button>
            ) : (
              <button type="button" onClick={supprimer} disabled={envoi}
                className="rounded-card bg-money-danger px-3 py-2 text-caption font-semibold text-money-bg">
                {t('money.ops.confirmDelete', 'Oui, supprimer')}
              </button>
            )}
          </div>
          {l.source !== 'manual' && (
            <p className="text-caption text-money-muted">
              {l.source === 'agent' ? t('money.ops.byAgent', 'Ajoutée par un agent.') : t('money.ops.imported', 'Importée d’un relevé.')}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
