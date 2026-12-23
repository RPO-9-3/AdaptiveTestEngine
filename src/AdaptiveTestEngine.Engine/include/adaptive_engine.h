#pragma once
#include <string>
#include <vector>

namespace engine {

struct Question { int id; int difficulty; };

struct SelectionResult {
    int question_id;
    bool is_correct;
    double new_level;
    std::string reason;
};

class AdaptiveEngine {
public:
    AdaptiveEngine(double initial_level = 2.5, double step = 0.4);

    SelectionResult evaluateAndSelect(
        double current_level,
        const std::string& selected_answer,
        const std::string& correct_answer,
        int difficulty,
        const std::vector<Question>& pool
    );

private:
    double initial_level_;
    double step_;
    double calculateNewLevel(double cur, bool is_correct);
    int findBestQuestion(double target, const std::vector<Question>& pool);
};

}