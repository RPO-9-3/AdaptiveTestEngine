#pragma once

#include <string>
#include <vector>

namespace engine {

struct AnswerRecord {
    int question_id;
    bool correct;
    int difficulty;
};

struct Question {
    int id;
    int difficulty;
};

struct SelectionResult {
    int question_id;
    double new_level;
    std::string reason;
};

class AdaptiveEngine {
public:
    AdaptiveEngine(double initial_level = 2.5, double step = 0.4);

    SelectionResult selectNextQuestion(
        double current_level,
        const std::vector<AnswerRecord>& history,
        const std::vector<Question>& pool
    );

private:
    double initial_level_;
    double step_;

    double calculateNewLevel(
        double current_level,
        const std::vector<AnswerRecord>& history
    );

    int findBestQuestion(
        double target_level,
        const std::vector<Question>& pool,
        const std::vector<AnswerRecord>& history
    );
};

}