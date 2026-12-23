#include "adaptive_engine.h"
#include <cmath>
#include <limits>
#include <sstream>

namespace engine {

AdaptiveEngine::AdaptiveEngine(double initial_level, double step)
    : initial_level_(initial_level), step_(step) {}

SelectionResult AdaptiveEngine::evaluateAndSelect(
    double current_level,
    const std::string& selected_answer,
    const std::string& correct_answer,
    int difficulty,
    const std::vector<Question>& pool
) {
    bool is_correct = (selected_answer == correct_answer);

    double new_level = calculateNewLevel(current_level, is_correct);

    int next_id = findBestQuestion(new_level, pool);

    std::ostringstream reason;
    reason << (is_correct ? "correct" : "incorrect")
           << " (selected=\"" << selected_answer
           << "\", difficulty=" << difficulty
           << "), level_shift=" << (new_level - current_level);

    return SelectionResult{next_id, is_correct, new_level, reason.str()};
}

double AdaptiveEngine::calculateNewLevel(double cur, bool is_correct) {
    double nl = cur + (is_correct ? step_ : -step_);
    if (nl < 1.0) nl = 1.0;
    if (nl > 5.0) nl = 5.0;
    return nl;
}

int AdaptiveEngine::findBestQuestion(double target, const std::vector<Question>& pool) {
    if (pool.empty()) return -1;
    int best = -1;
    double min_diff = std::numeric_limits<double>::max();
    for (const auto& q : pool) {
        double diff = std::abs(q.difficulty - target);
        if (diff < min_diff) { min_diff = diff; best = q.id; }
    }
    return best;
}

}