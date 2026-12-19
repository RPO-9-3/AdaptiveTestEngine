#include "adaptive_engine.h"
#include <cmath>
#include <algorithm>
#include <sstream>

namespace engine {

AdaptiveEngine::AdaptiveEngine(double initial_level, double step)
    : initial_level_(initial_level), step_(step) {}

SelectionResult AdaptiveEngine::selectNextQuestion(
    double current_level,
    const std::vector<AnswerRecord>& history,
    const std::vector<Question>& pool
) {
    double new_level = calculateNewLevel(current_level, history);

    int best_id = findBestQuestion(new_level, pool, history);

    int correct_count = 0;
    int incorrect_count = 0;
    for (const auto& ans : history) {
        if (ans.correct) correct_count++;
        else incorrect_count++;
    }

    std::ostringstream reason;
    reason << "correct=" << correct_count
           << ", incorrect=" << incorrect_count
           << ", level_shift=" << (new_level > current_level ? "+" : "")
           << (new_level - current_level);

    return SelectionResult{best_id, new_level, reason.str()};
}

double AdaptiveEngine::calculateNewLevel(
    double current_level,
    const std::vector<AnswerRecord>& history
) {
    if (history.empty()) {
        return initial_level_;
    }

    const auto& last = history.back();

    double new_level = current_level;

    if (last.correct) {
        new_level += step_;
    } else {
        new_level -= step_;
    }

    if (new_level < 1.0) new_level = 1.0;
    if (new_level > 5.0) new_level = 5.0;

    return new_level;
}

int AdaptiveEngine::findBestQuestion(
    double target_level,
    const std::vector<Question>& pool,
    const std::vector<AnswerRecord>& history
) {
    std::vector<int> answered_ids;
    for (const auto& ans : history) {
        answered_ids.push_back(ans.question_id);
    }

    int best_id = -1;
    double min_diff = std::numeric_limits<double>::max();

    for (const auto& q : pool) {
        bool already_answered = false;
        for (int id : answered_ids) {
            if (id == q.id) {
                already_answered = true;
                break;
            }
        }
        if (already_answered) continue;

        double diff = std::abs(q.difficulty - target_level);

        if (diff < min_diff) {
            min_diff = diff;
            best_id = q.id;
        }
    }

    return best_id;
}

}