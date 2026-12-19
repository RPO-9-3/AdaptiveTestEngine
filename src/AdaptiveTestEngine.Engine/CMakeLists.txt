cmake_minimum_required(VERSION 3.20)
project(AdaptiveTestEngine LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

include_directories(
    ${CMAKE_SOURCE_DIR}/include
    ${CMAKE_SOURCE_DIR}/lib
)

add_executable(test_engine
    main.cpp
    src/adaptive_engine.cpp
)

if(WIN32)
    target_link_libraries(test_engine PRIVATE ws2_32)
endif()