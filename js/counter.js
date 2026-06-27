import { state, persistState } from './state.js';
import { renderUI } from './ui.js';
import { playBell } from './utils.js';
import { recordMalaCompletion } from './stats.js';
import { trackEvent } from './analytics.js';
import { performHaptic } from './accessibility-service.js';
import { recordPracticeMala } from './habit-service.js';

export function incrementJapa(bellSound) {
  if (state.locked) {
    return { malaCompleted: false, dailyGoalAchieved: false };
  }

  performHaptic(30);

  state.beads++;
  state.lifetime++;

  let malaCompleted = false;
  let dailyGoalAchieved = false;
  let achievements = [];

  if (state.beads >= state.malaGoal) {
    state.beads = 0;
    state.malas++;
    malaCompleted = true;
    const habitResult = recordPracticeMala();
    dailyGoalAchieved = habitResult.dailyGoalAchieved;
    achievements = habitResult.achievements;
    recordMalaCompletion(state.mantra);
    playBell(bellSound);

    trackEvent('mala_completed', {
      mantra: state.mantra,
      mala_goal: state.malaGoal,
      total_malas: state.malas
    });

    if (dailyGoalAchieved) {
      trackEvent('daily_goal_achieved', {
        mantra: state.mantra,
        malas_today: habitResult.todayMalas
      });
    }

    achievements.forEach((achievement) => {
      trackEvent('achievement_unlocked', {
        achievement_id: achievement.id,
        achievement_title: achievement.title
      });
    });
  }

  persistState();
  renderUI();
  return { malaCompleted, dailyGoalAchieved, achievements };
}
