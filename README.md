# AdaptiveTestEngine

Система адаптивного онлайн-тестирования с микросервисной архитектурой. Позволяет проводить тестирование с динамической подстройкой сложности вопросов через веб-панель или мобильное приложение, обеспечивая точную оценку уровня знаний.

## Описание проекта

Проект разработан в рамках учебной практики и демонстрирует навыки:
- построения микросервисной архитектуры;
- работы с разными языками программирования в рамках одной системы;
- интеграции с Docker и реляционной СУБД PostgreSQL;
- создания кроссплатформенных клиентов (Web + Mobile).

Преподаватель формирует банк вопросов с разными уровнями сложности через веб-панель. Студент начинает тест в мобильном приложении — система анализирует ответы в реальном времени и алгоритмически подбирает следующие вопросы, повышая или понижая сложность для адаптации под уровень пользователя.

## Технологический стек

| Компонент                | Технология                          | 
|--------------------------|-------------------------------------|
| Основной API             | C# + ASP.NET Core               | 
| Алгоритмическое ядро     | C++ (CMake, cpp-httplib, nlohmann/json) | 
| Web-клиент               | React + TypeScript + Vite           | 
| Mobile-клиент            | Flutter (Dart)                      | 
| База данных              | PostgreSQL                        | 
| ORM                      | Entity Framework Core + Npgsql      |
| Инфраструктура           | Docker                              |  

## Быстрый старт

### 1. Поднять инфраструктуру
```bash
cd AdaptiveTestEngine
docker-compose up -d
```

### 2. Запустить C# API
```bash
cd src/AdaptiveTestEngine.Api
dotnet restore
dotnet run
```

### 3. Запустить C++ Engine
```bash
cd src/AdaptiveTestEngine.Engine
mkdir build && cd build
cmake ..
cmake --build . --config Release
./Release/test_engine
```

### 4. Запустить Web-клиент
```bash
cd src/AdaptiveTestEngine.Web
npm install
npm run dev
```

### 5. Запустить Mobile-клиент
```bash
cd src/AdaptiveTestEngine.Mobile
flutter pub get
flutter run -d windows
```

## Основные API Endpoints (планируемые)

| Метод  | Путь                        | Описание                       |
|--------|-----------------------------|--------------------------------|
| POST   | /api/auth/register          | Регистрация пользователя       |
| POST   | /api/auth/login             | Получение JWT-токена           |
| POST   | /api/questions              | Добавить вопрос в банк         |
| GET    | /api/questions              | Список вопросов с фильтрацией  |
| PUT    | /api/questions/{id}         | Обновить вопрос                |
| POST   | /api/tests/start            | Начать сессию тестирования     |
| POST   | /api/tests/{id}/answer      | Отправить ответ                |
| GET    | /api/tests/{id}/next        | Получить следующий вопрос      |
| GET    | /api/tests/{id}/result      | Итоговый результат теста       |