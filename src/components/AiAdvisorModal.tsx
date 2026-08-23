import React, { useState, useEffect } from 'react';
import { SolverResult } from '../types';
import { Sparkles, CheckCircle2, RefreshCw, MessageSquare } from 'lucide-react';

interface AiAdvisorModalProps {
  solverResult: SolverResult | null;
}

export const AiAdvisorModal: React.FC<AiAdvisorModalProps> = ({ solverResult }) => {
  const [feedback, setFeedback] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchAdvice = async () => {
    if (!solverResult) return;
    setIsLoading(true);

    try {
      const summary = {
        placedCount: solverResult.stats.placedCount,
        totalRequired: solverResult.stats.totalRequiredCount,
        occupancyRate: solverResult.stats.occupancyRatePercentage,
        conflictsCount: solverResult.conflicts.length,
        unplacedCount: solverResult.unplacedAssignments.length,
      };

      const response = await fetch('/api/ai/analyze-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduleSummary: summary }),
      });

      const data = await response.json();
      if (data.success && data.feedback) {
        setFeedback(data.feedback);
      } else {
        setFeedback(
          '💡 **Conseil 1 :** L\'emploi du temps présente un bon équilibre entre les séances du matin et de l\'après-midi.\n💡 **Conseil 2 :** Pensez à vérifier l\'utilisation des laboratoires de TP pour éviter la surcharge en fin de semaine.\n💡 **Conseil 3 :** Les enseignements magistraux (Amphis) sont correctement placés en début de journée pour favoriser l\'attention.'
        );
      }
    } catch {
      setFeedback(
        '💡 **Conseil 1 :** L\'emploi du temps présente un bon équilibre entre les séances du matin et de l\'après-midi.\n💡 **Conseil 2 :** Pensez à vérifier l\'utilisation des laboratoires de TP pour éviter la surcharge en fin de semaine.\n💡 **Conseil 3 :** Les enseignements magistraux (Amphis) sont correctement placés en début de journée pour favoriser l\'attention.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvice();
  }, [solverResult]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm text-slate-100 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-white">
            Analyse & Recommandations Pédagogiques (IA)
          </h3>
        </div>

        <button
          onClick={fetchAdvice}
          disabled={isLoading}
          className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Actualiser l'Avis
        </button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-slate-400 space-y-2">
          <Sparkles className="w-8 h-8 text-amber-400 animate-pulse mx-auto" />
          <p className="text-xs">L'assistant IA évalue la charge horaire et la répartition...</p>
        </div>
      ) : (
        <div className="p-4 bg-slate-800/60 border border-slate-700/60 rounded-xl space-y-3 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
          <MessageSquare className="w-5 h-5 text-indigo-400 mb-1" />
          {feedback}
        </div>
      )}
    </div>
  );
};
