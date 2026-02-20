import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useState } from 'react';

export default function Portfolio() {
  const [generating, setGenerating] = useState(false);
  const { data: portfolioData, isLoading } = useQuery({
    queryKey: ['portfolio'],
    queryFn: () => api.getPortfolioData(),
  });

  const { data: snapshots } = useQuery({
    queryKey: ['portfolio-snapshots'],
    queryFn: () => api.getPortfolioSnapshots(),
  });

  const queryClient = useQueryClient();

  const createSnapshotMutation = useMutation({
    mutationFn: () => api.createPortfolioSnapshot(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-snapshots'] });
    },
  });

  const exportToPDF = () => {
    if (!portfolioData) return;
    setGenerating(true);

    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;

      // Header
      doc.setFontSize(24);
      doc.setTextColor(139, 92, 246); // Primary color
      doc.text('Learning Portfolio', pageWidth / 2, 20, { align: 'center' });

      // User Info
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text(portfolioData.user.name, pageWidth / 2, 30, { align: 'center' });
      doc.text(portfolioData.user.email, pageWidth / 2, 36, { align: 'center' });

      // Summary Stats
      doc.setFontSize(16);
      doc.setTextColor(139, 92, 246);
      doc.text('Summary', 14, 50);

      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      const summaryY = 58;
      doc.text(`Total Study Time: ${portfolioData.summary.totalHours} hours`, 14, summaryY);
      doc.text(`Skills Completed: ${portfolioData.summary.skillsCompleted}/${portfolioData.summary.skillsTotal}`, 14, summaryY + 6);
      doc.text(`Topics Completed: ${portfolioData.summary.topicsCompleted}/${portfolioData.summary.topicsTotal}`, 14, summaryY + 12);
      doc.text(`Average Quiz Score: ${portfolioData.summary.averageQuizScore}%`, 14, summaryY + 18);
      doc.text(`Current Streak: ${portfolioData.summary.currentStreak} days`, 14, summaryY + 24);
      doc.text(`Total XP: ${portfolioData.summary.totalXP}`, 14, summaryY + 30);
      doc.text(`Achievements: ${portfolioData.summary.achievementsEarned}`, 14, summaryY + 36);

      // Skills Table
      doc.setFontSize(16);
      doc.setTextColor(139, 92, 246);
      doc.text('Skills Progress', 14, summaryY + 50);

      const skillsData = portfolioData.skills.map((skill: any) => [
        skill.title,
        `${skill.progress}%`,
        `${skill.topicsCompleted}/${skill.topicsTotal}`,
        `${skill.hoursSpent}h`,
      ]);

      autoTable(doc, {
        head: [['Skill', 'Progress', 'Topics', 'Hours']],
        body: skillsData,
        startY: summaryY + 56,
        theme: 'grid',
        headStyles: { fillColor: [139, 92, 246] },
      });

      // Achievements
      if (portfolioData.achievements.length > 0) {
        const finalY = (doc as any).lastAutoTable.finalY || summaryY + 100;
        doc.setFontSize(16);
        doc.setTextColor(139, 92, 246);
        doc.text('Achievements', 14, finalY + 10);

        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        let achievementY = finalY + 18;
        portfolioData.achievements.slice(0, 5).forEach((achievement: any) => {
          doc.text(`${achievement.icon} ${achievement.title}`, 14, achievementY);
          achievementY += 6;
        });
      }

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(`Generated on ${new Date(portfolioData.generatedAt).toLocaleDateString()}`, pageWidth / 2, doc.internal.pageSize.height - 10, { align: 'center' });

      // Save
      doc.save(`portfolio-${new Date().toISOString().split('T')[0]}.pdf`);
      setGenerating(false);
    } catch (error) {
      console.error('PDF generation error:', error);
      setGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]" role="status" aria-label="Loading portfolio">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-2 border-surface-200 dark:border-surface-700 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500 dark:text-surface-400">Loading portfolio...</p>
        </div>
      </div>
    );
  }

  if (!portfolioData) {
    return (
      <div className="card p-8 sm:p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
          <span className="text-3xl" aria-hidden="true">📊</span>
        </div>
        <p className="text-surface-500 dark:text-surface-400">No portfolio data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span aria-hidden="true">📊</span> My Portfolio
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
            Your learning journey at a glance
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            onClick={() => createSnapshotMutation.mutate()}
            disabled={createSnapshotMutation.isPending}
            className="btn btn-secondary flex-1 sm:flex-none"
            aria-busy={createSnapshotMutation.isPending}
          >
            {createSnapshotMutation.isPending ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving...
              </>
            ) : (
              <>💾 Save Snapshot</>
            )}
          </button>
          <button
            onClick={exportToPDF}
            disabled={generating}
            className="btn btn-primary flex-1 sm:flex-none"
            aria-busy={generating}
          >
            {generating ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating...
              </>
            ) : (
              <>📄 Export PDF</>
            )}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" role="region" aria-label="Portfolio summary">
        <article className="card p-4 sm:p-5">
          <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Total Hours</div>
          <div className="text-2xl sm:text-3xl font-bold text-primary-600 dark:text-primary-400 mt-1">
            {portfolioData.summary.totalHours}
          </div>
        </article>
        <article className="card p-4 sm:p-5">
          <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Skills Completed</div>
          <div className="text-2xl sm:text-3xl font-bold text-accent-emerald mt-1">
            {portfolioData.summary.skillsCompleted}/{portfolioData.summary.skillsTotal}
          </div>
        </article>
        <article className="card p-4 sm:p-5">
          <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Avg Quiz Score</div>
          <div className="text-2xl sm:text-3xl font-bold text-accent-amber mt-1">
            {portfolioData.summary.averageQuizScore}%
          </div>
        </article>
        <article className="card p-4 sm:p-5">
          <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Current Streak</div>
          <div className="text-2xl sm:text-3xl font-bold text-accent-rose mt-1">
            {portfolioData.summary.currentStreak}<span aria-hidden="true">🔥</span>
          </div>
        </article>
      </div>

      {/* Skills Progress */}
      <section className="card p-4 sm:p-6" aria-labelledby="skills-progress-title">
        <h2 id="skills-progress-title" className="text-lg sm:text-xl font-bold mb-4 text-surface-900 dark:text-white">
          Skills Progress
        </h2>
        <ul className="space-y-4" role="list">
          {portfolioData.skills.map((skill: any, idx: number) => (
            <li key={idx} className="border-b border-surface-200 dark:border-surface-700 pb-4 last:border-0 last:pb-0">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-sm sm:text-base text-surface-900 dark:text-white">{skill.title}</h3>
                <span className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">{skill.progress}%</span>
              </div>
              <div className="progress-bar mb-2">
                <div
                  className="progress-bar-fill bg-gradient-to-r from-primary-500 to-accent-cyan"
                  style={{ width: `${skill.progress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                <span>Topics: {skill.topicsCompleted}/{skill.topicsTotal}</span>
                <span>Hours: {skill.hoursSpent}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Achievements */}
      {portfolioData.achievements.length > 0 && (
        <section className="card p-4 sm:p-6" aria-labelledby="portfolio-achievements-title">
          <h2 id="portfolio-achievements-title" className="text-lg sm:text-xl font-bold mb-4 text-surface-900 dark:text-white">
            Achievements
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4" role="list">
            {portfolioData.achievements.map((achievement: any, idx: number) => (
              <li key={idx} className="flex items-center gap-3 p-3 bg-surface-50 dark:bg-surface-800/50 rounded-xl">
                <span className="text-2xl sm:text-3xl flex-shrink-0" aria-hidden="true">{achievement.icon}</span>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base text-surface-900 dark:text-white truncate">{achievement.title}</div>
                  <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 line-clamp-1">{achievement.description}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Snapshots History */}
      {snapshots && snapshots.length > 0 && (
        <section className="card p-4 sm:p-6" aria-labelledby="snapshots-title">
          <h2 id="snapshots-title" className="text-lg sm:text-xl font-bold mb-4 text-surface-900 dark:text-white">
            Snapshot History
          </h2>
          <ul className="space-y-2" role="list">
            {snapshots.slice(0, 5).map((snapshot: any) => (
              <li key={snapshot.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-surface-50 dark:bg-surface-800/50 rounded-xl">
                <div>
                  <time className="font-semibold text-sm sm:text-base text-surface-900 dark:text-white">
                    {new Date(snapshot.snapshot_date).toLocaleDateString()}
                  </time>
                  <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                    {snapshot.total_hours}h • {snapshot.skills_completed} skills • {snapshot.topics_completed} topics
                  </div>
                </div>
                <div className="text-primary-600 dark:text-primary-400 font-semibold text-sm sm:text-base">
                  {snapshot.total_xp} XP
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {createSnapshotMutation.isSuccess && (
        <div className="fixed bottom-4 right-4 p-4 rounded-xl bg-accent-emerald/10 dark:bg-accent-emerald/20 border border-accent-emerald/30 text-accent-emerald text-sm shadow-lg animate-fade-in" role="status">
          Snapshot saved successfully!
        </div>
      )}
    </div>
  );
}
