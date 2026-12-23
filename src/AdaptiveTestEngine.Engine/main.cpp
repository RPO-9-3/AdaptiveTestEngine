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
            std::string selected = body["selected_answer"].get<std::string>();
            std::string correct  = body["correct_answer"].get<std::string>();
            int difficulty       = body["difficulty"].get<int>();

            std::vector<engine::Question> pool;
            for (const auto& q : body["pool"]) {
                pool.push_back({ q["id"].get<int>(), q["difficulty"].get<int>() });
            }

            auto r = engine.evaluateAndSelect(current_level, selected, correct, difficulty, pool);

            json response = {
                {"is_correct",  r.is_correct},
                {"new_level",   r.new_level},
                {"question_id", r.question_id},
                {"reason",      r.reason}
            };
            res.set_content(response.dump(), "application/json");
        } catch (const std::exception& e) {
            res.status = 400;
            res.set_content(json{{"error", e.what()}}.dump(), "application/json");
        }
    });

    std::cout << "AdaptiveTestEngine C++ core started on port 8080" << std::endl;
    svr.listen("0.0.0.0", 8080);
    return 0;
}