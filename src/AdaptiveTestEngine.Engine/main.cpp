#include "httplib.h"
#include "json.hpp"
#include "adaptive_engine.h"

#include <iostream>
#include <vector>

using json = nlohmann::json;

int main() {
    engine::AdaptiveEngine engine(2.5, 0.4);

    httplib::Server svr;

    svr.Get("/health", [](const httplib::Request&, httplib::Response& res) {
        res.set_content("OK", "text/plain");
    });

    svr.Post("/next-question", [&engine](const httplib::Request& req, httplib::Response& res) {
        try {
            auto body = json::parse(req.body);

            double current_level = body["current_level"].get<double>();

            std::vector<engine::AnswerRecord> history;
            for (const auto& ans : body["answered"]) {
                history.push_back({
                    ans["question_id"].get<int>(),
                    ans["correct"].get<bool>(),
                    ans["difficulty"].get<int>()
                });
            }

            std::vector<engine::Question> pool;
            for (const auto& q : body["pool"]) {
                pool.push_back({
                    q["id"].get<int>(),
                    q["difficulty"].get<int>()
                });
            }

            auto result = engine.selectNextQuestion(current_level, history, pool);

            json response = {
                {"question_id", result.question_id},
                {"new_level", result.new_level},
                {"reason", result.reason}
            };

            res.set_content(response.dump(), "application/json");

        } catch (const std::exception& e) {
            json error = {
                {"error", std::string(e.what())}
            };
            res.status = 400;
            res.set_content(error.dump(), "application/json");
        }
    });

    std::cout << "AdaptiveTestEngine C++ core started on port 8080" << std::endl;
    svr.listen("0.0.0.0", 8080);

    return 0;
}