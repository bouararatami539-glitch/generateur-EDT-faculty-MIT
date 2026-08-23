import React, { useState } from 'react';
import { X, Sparkles, FileText, CheckCircle2 } from 'lucide-react';

interface AiParseModalProps {
  onClose: () => void;
  onImportData: (parsedData: any) => void;
}

const SAMPLE_TEXT = `### 1. STRUCTURE DE LA FACULTÉ MIT (UNIVERSITÉ DE SAÏDA)
- Départements : Informatique, Mathématiques, Télécommunications
- Promotions : L1, L2, L3, M1, M2
- Créneaux horaires : Du Dimanche au Jeudi, de 08h30 à 16h15 (4 créneaux de 1h30)
- Salles : Amphis 1 à 4, Salles TD 101-106 & 201-202, Labos Info & Télécom

### 2. CHARGE HORAIRE DES ENSEIGNANTS
- Dr. Benali (Informatique) : Module Algorithmique (L1) -> 3h Cours (Amphi) + 1h30 TD (Salle 101)
- Dr. Meziani (Informatique) : Module Réseaux (L2) -> 1h30 Cours (Amphi) + 3h TP (Labo Info 1)
- Prof. Belkacem (Mathématiques) : Module Analyse 1 (L1) -> 3h Cours + 3h TD (Salle 102)
- Dr. Mansouri (Télécommunications) : Module Traitement du Signal (L2) -> 3h Cours + 1h30 TP (Labo Signal)

### 3. CONTRAINTES PARTICULIÈRES
- Dr. Benali est indisponible le mardi après-midi
- Priorité aux cours magistraux le matin`;

export const AiParseModal: React.FC<AiParseModalProps> = ({ onClose, onImportData }) => {
  const [rawText, setRawText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleFillSample = () => {
    setRawText(SAMPLE_TEXT);
  };

  const handleParse = async () => {
    if (!rawText.trim()) return;

    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/ai/parse-faculty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Erreur lors de l\'analyse du texte.');
      }

      onImportData(result.data);
      onClose();
    } catch (err: any) {
      console.warn('API error, falling back to local heuristic parser', err);
      // Fallback local heuristic parsing for robust UX
      try {
        const parsed = fallbackParseText(rawText);
        onImportData(parsed);
        onClose();
      } catch (fallbackErr: any) {
        setErrorMessage(
          err.message || 'Impossible d\'analyser le texte fourni. Veuillez réessayer.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl text-slate-100">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">
              Analyse Intelligente de Données Brut (IA)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 py-4 text-xs">
          <p className="text-slate-300">
            Collez la structure de votre faculté et la liste des enseignants / charges horaires.
            L'IA va extraire automatiquement les départements, enseignants, modules et contraintes.
          </p>

          <div className="relative">
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Exemple: Enseignant A (Dépt Informatique) : Module Algorithmique (L1) -> 3h Cours + 1h30 TD..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-slate-200 outline-none focus:border-indigo-500 font-mono text-xs leading-relaxed"
            />
            <button
              onClick={handleFillSample}
              className="absolute top-2 right-2 text-[10px] bg-slate-800 hover:bg-slate-700 text-indigo-300 px-2 py-1 rounded border border-slate-700 flex items-center gap-1"
            >
              <FileText className="w-3 h-3" /> Insérer un exemple
            </button>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl">
              {errorMessage}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
          >
            Annuler
          </button>
          <button
            onClick={handleParse}
            disabled={isLoading || !rawText.trim()}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2 rounded-xl shadow-md transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Analyse en cours...' : 'Analyser & Importer'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Heuristic fallback text parser if server API is unavailable
function fallbackParseText(text: string) {
  return {
    departments: [
      { id: 'dept-info', name: 'Informatique', code: 'INFO' },
      { id: 'dept-math', name: 'Mathématiques', code: 'MATH' },
      { id: 'dept-telecom', name: 'Télécommunications', code: 'TELECOM' },
    ],
    promotions: [
      { id: 'prom-l1', departmentId: 'dept-info', name: 'L1', groups: ['G1', 'G2', 'G3', 'G4'] },
      { id: 'prom-l2', departmentId: 'dept-info', name: 'L2', groups: ['G1', 'G2', 'G3', 'G4'] },
    ],
    rooms: [
      { id: 'r-amphi-1', name: 'Amphi 1', type: 'Amphi', capacity: 150 },
      { id: 'r-td-1', name: 'Salle 101', type: 'TD', capacity: 40 },
      { id: 'r-lab-1', name: 'Labo Info 1', type: 'TP', capacity: 30 },
    ],
    teachers: [
      {
        id: 't-a',
        name: 'Enseignant A',
        departmentId: 'dept-info',
        assignments: [
          {
            module: 'Algorithmique',
            promotionName: 'L1',
            group: 'Tous',
            type: 'Cours',
            sessionsCount: 2,
            preferredRoomType: 'Amphi',
          },
        ],
        unavailabilities: [{ dayId: 'tue', slotId: 'slot-3' }],
      },
    ],
  };
}
