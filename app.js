
// ======================================
// 1. МАССИВ НАПРАВЛЕНИЙ
// ======================================

const directions = [
    { name: "Рязань", count: 0 },
    { name: "Владимир", count: 0 },
    { name: "Тула", count: 0 },
    { name: "Москва", count: 0 }
];

const actionHistory = [];

const reportHistory = [];

const REPORT_HISTORY_KEY = "vehicleReportHistory";

const DIRECTIONS_STORAGE_KEY = "vehicleDirections";

let activeWorkDay = getWorkDayKey();

let copyStatusTimer;

const calendarDate = new Date();

calendarDate.setDate(1);

let selectedCalendarDay = null;

let reportSourceKey = "";

// ======================================
// 2. ПОЛУЧАЕМ HTML-ЭЛЕМЕНТЫ
// ======================================

const directionsList = document.getElementById("directions-list");

const totalElement = document.getElementById("total-count");

const directionSelect = document.getElementById("direction-select");

const addTransportButton = document.getElementById("add-transport-btn")

const newDirectionInput = document.getElementById("new-direction-input");

const addDirectionButton = document.getElementById("add-direction-btn");

const undoButton = document.getElementById("undo-btn");

const dateElement = document.getElementById("current-date");

const reportText = document.getElementById("report-text");

const generateReportButton = document.getElementById("generate-report-btn");

const saveReportButton = document.getElementById("save-report-btn");

const reportHistoryList = document.getElementById("report-history");

const statisticsMonth = document.getElementById("statistics-month");

const monthlyTotal = document.getElementById("monthly-total");

const monthlyDirections = document.getElementById("monthly-directions");

const copyReportButton = document.getElementById("copy-report-btn");

const copyStatus = document.getElementById("copy-status");

const prevMonthButton = document.getElementById("prev-month-btn");

const nextMonthButton = document.getElementById("next-month-btn");

const calendarMonthLabel = document.getElementById("calendar-month-label");

const calendarDays = document.getElementById("calendar-days");

const showAllReportsButton = document.getElementById("show-all-reports-btn");

const historyFilterLabel = document.getElementById("history-filter-label");

const archivePreview = document.getElementById("archive-preview");




// console.log(reportText);
// console.log(generateReportButton);

function getReportSourceKey(date = new Date()) {

    return JSON.stringify({
        date: getCalendarDateKey(date),
        directions: directions
    });

}
// ======================================
// ФУНКЦИЯ ОТЧЁТА
// ======================================

function generateReport() {
    const today = new Date();

    const reportDate = today.toLocaleDateString("ru-RU");

    const reportLines = [];

    directions.forEach(function(direction) {

        if (direction.count > 0) {
            reportLines.push(
                `${direction.name}: ${direction.count} ТС`
            );
        }
    });

    if (reportLines.length === 0) {
        reportLines.push("Нет загруженных ТС.");
    }

    const reportContent = `Отчет за ${reportDate}\n\n`
     + reportLines.join("\n") + 
     `\n\nВсего: ${calculateTotal()} ТС`; 

     reportText.value = reportContent;
     reportSourceKey = getReportSourceKey(today);
}

generateReportButton.addEventListener("click", function() {

    checkDailyReset();
    generateReport();

});

// СОХРАНЕНИЕ ОТЧЕТА

function saveReportToHistory() {

    if (checkDailyReset()) {
    return;
}

    // Получаем текст отчёта
    const reportContent = reportText.value;

    // Проверяем, есть ли текст
    if (reportContent.trim() === "") {

        alert("Сначала сформируйте отчёт!");

        return;
    }


    // Создаём снимок текущих направлений
    if (reportSourceKey !== getReportSourceKey()) {

    alert("Данные изменились. Сформируйте отчёт заново!");

    return;

}
    const directionSnapshot = [];

    directions.forEach(function(direction) {

        directionSnapshot.push({
            name: direction.name,
            count: direction.count
        });

    });


    // Создаём объект сохранённого отчёта
    const report = {

        createdAt: new Date().toISOString(),

        content: reportContent,

        directions: directionSnapshot,

        totalCount: calculateTotal()

    };


    // Добавляем отчёт в историю
    reportHistory.push(report);


    // Сохраняем историю в браузере
    saveReportHistoryToStorage();


    // Обновляем отображение истории
    renderReportHistory();

    renderMonthlyStatistics();

    renderCalendar();

}




function renderReportHistory() {

    reportHistoryList.textContent = "";

    let visibleReports = reportHistory;

    // Фильтруем отчёты по выбранной дате
    if (selectedCalendarDay !== null) {

        visibleReports = reportHistory.filter(function(report) {

            return getCalendarDateKey(
                new Date(report.createdAt)
            ) === selectedCalendarDay;

        });

        historyFilterLabel.textContent =
            `Отчёты за ${selectedCalendarDay}`;

    } else {

        historyFilterLabel.textContent =
            "Все сохранённые отчёты";

    }

    // Проверяем наличие отчётов
    if (visibleReports.length === 0) {

        reportHistoryList.textContent =
            "Отчётов нет.";

        return;

    }

    // Отображаем отчёты
    visibleReports.forEach(function(report, index) {

        const reportElement = document.createElement("div");

        const reportInfo = document.createElement("p");

        const reportDate = new Date(report.createdAt);

        reportInfo.textContent =
            `Отчёт №${index + 1} — ${reportDate.toLocaleString("ru-RU")}`;

        const openButton = document.createElement("button");

        openButton.textContent = "Открыть отчёт";

        openButton.addEventListener("click", function() {

            archivePreview.value = report.content;

        });

        reportElement.append(reportInfo, openButton);

        reportHistoryList.append(reportElement);

    });

}


saveReportButton.addEventListener("click", saveReportToHistory);

// =====================================
// функция — сохранение истории.
// =====================================

function saveReportHistoryToStorage() {

    const historyString = JSON.stringify(reportHistory);
    localStorage.setItem(REPORT_HISTORY_KEY, historyString);
}
// функция — загрузка истории.


function loadReportHistoryFromStorage() {

    const savedHistory = localStorage.getItem(REPORT_HISTORY_KEY);

    if (savedHistory === null) {
        return;
    }

    try {

        const parsedHistory = JSON.parse(savedHistory);

        if (!Array.isArray(parsedHistory)) {
            return;
        }

        reportHistory.splice(
            0,
            reportHistory.length,
            ...parsedHistory
        );

    } catch (error) {

        console.error("Ошибка загрузки истории:", error);

    }
}



function saveDirectionsToStorage() {

    const currentState = {

        workDay: activeWorkDay,

        directions: directions

    };

    localStorage.setItem(
        DIRECTIONS_STORAGE_KEY,
        JSON.stringify(currentState)
    );

}

// ФУНКЦИЯ ЗАГРУЗКИ


function loadDirectionsFromStorage() {

    const savedData = localStorage.getItem(
        DIRECTIONS_STORAGE_KEY
    );

    if (savedData === null) {

        saveDirectionsToStorage();
        return;

    }

    try {

        const parsedData = JSON.parse(savedData);

        // Поддержка старого формата хранения

        if (Array.isArray(parsedData)) {

            directions.splice(
                0,
                directions.length,
                ...parsedData
            );

            saveDirectionsToStorage();

            return;

        }

        // Загрузка нового формата

        if (Array.isArray(parsedData.directions)
            && typeof parsedData.workDay === "string") {

            activeWorkDay = parsedData.workDay;

            directions.splice(
                0,
                directions.length,
                ...parsedData.directions
            );

        }

    } catch (error) {

        console.error("Ошибка загрузки данных:", error);

    }

}

// ======================================
// 2.1. УСТАНОВКА ТЕКУЩЕЙ ДАТЫ
// ======================================

function renderCurrentDate() {

     // Создаём объект текущей даты/
    const today = new Date();

// Форматируем дату в виде "ДД.ММ.ГГГГ"

    const formattedDate = today.toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

// Выводим дату на страницу

    dateElement.textContent = formattedDate;
}

// ======================================
// 3. ПОДСЧЁТ ОБЩЕГО КОЛИЧЕСТВА ТС
// ======================================

function calculateTotal() {

    let totalCount = 0;

    directions.forEach(function(direction) {

        totalCount += direction.count;

    });

    return totalCount;

}
//=====================================
//КНОПКА ОТМЕНЫ

function changeDirectionCount(direction, change) {
    checkDailyReset();
    if(!direction) {

        return;
}
if (direction.count + change < 0) {

    return;
}

actionHistory.push({
    directionName: direction.name,
    previousCount: direction.count
});

direction.count += change;
saveDirectionsToStorage();
renderDirections();
}


// ======================================
// 4. ОТОБРАЖЕНИЕ СПИСКА НАПРАВЛЕНИЙ
// ======================================

function renderDirections() {

    // Очищаем старый список
    directionsList.textContent = "";

    // Перебираем все направления
    directions.forEach(function(direction) {

        // Создаём контейнер направления
        const directionElement = document.createElement("div");

        directionElement.classList.add("direction-item");


        // Создаём название направления
        const directionInfo = document.createElement("span");

        directionInfo.textContent =
            `${direction.name} — ${direction.count} ТС`;


        // Создаём кнопку уменьшения
        const removeButton = document.createElement("button");

        removeButton.textContent = "−";

        // Блокируем кнопку, если количество равно нулю
        removeButton.disabled = direction.count === 0;


        // Обработчик уменьшения количества
        removeButton.addEventListener("click", function() {

            if (direction.count > 0) {

                changeDirectionCount(direction, -1);

            }

        });


        // Создаём кнопку увеличения
        const addButton = document.createElement("button");

        addButton.textContent = "+";


        // Обработчик увеличения количества
        addButton.addEventListener("click", function() {

            changeDirectionCount(direction, 1);

        });


        // Добавляем элементы в контейнер
        directionElement.append(
            directionInfo,
            removeButton,
            addButton
        );


        // Добавляем направление на страницу
        directionsList.append(directionElement);

    });


    // Обновляем общее количество ТС
    totalElement.textContent =
        `Всего загружено: ${calculateTotal()} ТС`;

    undoButton.disabled = actionHistory.length === 0;

}


// ======================================
// 5. ЗАПОЛНЕНИЕ ВЫПАДАЮЩЕГО СПИСКА
// ======================================

function renderDirectionSelect() {

    // Очищаем выпадающий список
    directionSelect.innerHTML = "";


    // Создаём начальную подсказку
    const defaultOption = document.createElement("option");

    defaultOption.value = "";

    defaultOption.textContent = "Выберите направление";

    directionSelect.append(defaultOption);


    // Перебираем все направления
    directions.forEach(function(direction) {

        // Создаём вариант выбора
        const option = document.createElement("option");

        option.value = direction.name;

        option.textContent = direction.name;


        // Добавляем город в выпадающий список
        directionSelect.append(option);

    });

}

// ======================================
// 6. ДОБАВЛЕНИЕ ТРАНСПОРТА
// ======================================
addTransportButton.addEventListener("click", function() {

    // Получаем выбранное направление
    const selectedName = directionSelect.value;

    //Проверяем, выбрано ли город
    if (selectedName === "") {
        alert("Сначала выберите направление!");

        return;
    }

    // Находим объект направления по имени
    const selectedDirection = directions.find(function(direction) {
        return direction.name === selectedName;
    });

    //Проверяем, найден ли объект направления
    if (!selectedDirection) {
        alert("Выбранное направление не найдено!");
        return;
    }

    // Увеличиваем количество ТС на 1
    changeDirectionCount(selectedDirection, 1);
});

// ======================================
// **. ДОБАВЛЕНИЕ НОВОГО НАПРАВЛЕНИЯ
// ======================================
// Добавляем новый город в массив
addDirectionButton.addEventListener("click", function() {
    checkDailyReset();

    const newCityName = newDirectionInput.value.trim();

    if(newCityName === "") {
        alert("Введите название направления!");
        return;
    }

    const existingDirection = directions.find(function(direction) {

        return direction.name.toLowerCase() === newCityName.toLowerCase();
});

if (existingDirection) {

    alert("Такое направление уже существует!");
    return;
}

directions.push(
    { name:newCityName,
     count: 0 });
     // Обновляем интерфейс
     saveDirectionsToStorage();
renderDirections();
renderDirectionSelect();
// Очищаем поле ввода
newDirectionInput.value = "";
    });

    // ======================================
    // ФУНКЦИЯ ОТМЕНЫ ПОСЛЕДНЕГО ДЕЙСТВИЯ
    // =====================================
function undoLastAction() {
    checkDailyReset();
    if (actionHistory.length === 0) {
        return;
    }

    const lastAction = actionHistory.pop();
    const direction = directions.find(function(item) {
        return item.name === lastAction.directionName;
    });

    if (!direction) {
        return;
    }

    direction.count = lastAction.previousCount;
    saveDirectionsToStorage();
    renderDirections();
}

undoButton.addEventListener("click", undoLastAction);
// ======================================
// Создаём функцию получения месяца
// ======================================
function getMonthKey (date) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    return `${year}-${month}`;
}

function setCurrentMonth() {
    const today = new Date();

    statisticsMonth.value = getMonthKey(today);
}


function getReportsByMonth(selectedMonth) {

    const filteredReports = reportHistory.filter(function(report) {

        const reportDate = new Date(report.createdAt);

        return getMonthKey(reportDate) === selectedMonth
            && Array.isArray(report.directions);

    });

    return filteredReports;

}

// =====================================
// Функция определения рабочего дня
// =====================================
function getWorkDayKey(date = new Date()) {
    
    const workDate = new Date(date);
     // Если ещё нет 08:00,
    // относим время к предыдущему рабочему дню
    if(workDate.getHours() < 8) {
        workDate.setDate(workDate.getDate() - 1);
    }

    const day = String(workDate.getDate())
    .padStart(2, "0");

    return `${getMonthKey(workDate)}-${day}`;
}
// =====================================
// Функция автоматического сброса
// =====================================
function checkDailyReset(now = new Date()) {

    const currentWorkDay = getWorkDayKey(now);

    if (currentWorkDay <= activeWorkDay) {
        return false;
    }

    localStorage.setItem(
        `vehicDirectionsBackup:${activeWorkDay}`,
        JSON.stringify(directions)
    );

    directions.forEach(function(directions) {
        directions.count = 0;
    });

    actionHistory.length = 0;

    activeWorkDay = currentWorkDay;

    saveDirectionsToStorage();
    renderDirections();
    renderCurrentDate();
    generateReport();

    console.log("Начался новый рабочий день!");

    return true;
}


// ======================================
// **ФУНКЦИЯ получения последнего отчёта
// ======================================
function getCalendarDateKey(date) {
    const day = String(date.getDate()).padStart(2, "0");

    return `${getMonthKey(date)}-${day}`;
}

function getLatestReportsByDay(selectedMonth) {
    const monthlyReports = getReportsByMonth(selectedMonth);

    const latestReports = monthlyReports.reduce(function(result, report) {
        const reportDate = new Date(report.createdAt);
        const dayKey = getCalendarDateKey(reportDate);
        const existingReport = result[dayKey];

        if(!existingReport ||
            new Date(report.createdAt).getTime() >
            new Date(existingReport.createdAt).getTime()) {
                result[dayKey] = report;
            }
            return result;
    },
    {}
);
return Object.values(latestReports);
};


function calculateMonthlyStatistics(selectedMonth) {

    // Получаем последние отчёты каждого дня
    const reports = getLatestReportsByDay(selectedMonth);

    // Считаем общее количество ТС за месяц
    const totalCount = reports.reduce(function(sum, report) {

        return sum + report.totalCount;

    }, 0);


const directionTotals = Object.create(null);

reports.forEach(function(report) {

    report.directions.forEach(function(direction) {

        if (directionTotals[direction.name] === undefined) {

            directionTotals[direction.name] = 0;

        }

        directionTotals[direction.name] += direction.count;

    });

});


    // Возвращаем результат
    return {
    totalCount: totalCount,
    daysCount: reports.length,
    directionTotals: directionTotals
};

}
// ======================================
// Создаём функцию отображения
// ======================================

function renderMonthlyStatistics() {

    // Получаем выбранный месяц
    const selectedMonth = statisticsMonth.value;

    // Рассчитываем статистику
    const statistics = calculateMonthlyStatistics(selectedMonth);

    // Отображаем общее количество ТС
    monthlyTotal.textContent =
        `Всего за месяц: ${statistics.totalCount} ТС`;

    // Очищаем предыдущий список
    monthlyDirections.textContent = "";

    // Проверяем наличие отчётов
    if (statistics.daysCount === 0) {

        monthlyDirections.textContent =
            "За выбранный месяц нет отчётов.";

        return;
    }

    // Отображаем статистику по направлениям
    Object.entries(statistics.directionTotals)
        .forEach(function([name, count]) {

            const directionElement = document.createElement("div");

            directionElement.textContent =
                `${name} — ${count} ТС`;

            monthlyDirections.append(directionElement);

        });

}
 
statisticsMonth.addEventListener(
    "change",
    renderMonthlyStatistics
);
// ======================================
// Функция копирования
// ======================================
async function copyReport () {
    clearTimeout(copyStatusTimer);
    const content = reportText.value;

    if(content.trim() === "") {
        copyStatus.textContent = 
        "Сначала сформируйте отчет!";
        return;
    }
    if (reportSourceKey !== getReportSourceKey()) {

    copyStatus.textContent =
        "Данные изменились. Сформируйте отчёт заново!";

    return;

}

    try {
        await navigator.clipboard.writeText(content);
        copyStatus.textContent = "Отчет скопирован!";
        copyStatusTimer = setTimeout(function() {

    copyStatus.textContent = "";

}, 3000);

    } catch (error) {
        copyStatus.textContent = "Не удалось скопировать отчет.";
        console.error("Ошибка копирования:", error);
    }
}

copyReportButton.addEventListener("click", copyReport);

// ======================================
//  Функция отображения календаря
// ======================================
function renderCalendar() {

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    calendarMonthLabel.textContent = 
    calendarDate.toLocaleDateString("ru-RU", {
        month: "long",
        year: "numeric"
    });
    calendarDays.textContent = "";

    const firstDay = new Date(year, month, 1);

    const startOffset = (firstDay.getDay() + 6) % 7;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < startOffset; i++) {
        const emptyCell = document.createElement("span");
        calendarDays.append(emptyCell);
    }

    for (let day = 1; day <= daysInMonth; day++) {

        const dayButton = document.createElement("button");

        dayButton.type = "button";
        dayButton.textContent = day;

        const date = new Date(year, month, day);
        const dayKey = getCalendarDateKey(date);

        const hasReports = reportHistory.some(function(report) {

            return getCalendarDateKey(
                new Date(report.createdAt)
            ) === dayKey;
        });

        if(hasReports) {
            dayButton.classList.add("has-reports");
        }

        if(selectedCalendarDay === dayKey) {
            dayButton.classList.add("selected-day");
        }

        dayButton.addEventListener("click", function() {

            selectedCalendarDay = dayKey;

            archivePreview.value = "";

            renderCalendar();
            renderReportHistory();
        });

        calendarDays.append(dayButton);
    }
}

// ПЕРЕКЛЮЧЕНИЕ МЕСЯЦЕВ
function changeCalendarMonth(change) {

    calendarDate.setMonth(
        calendarDate.getMonth() + change
    );

    selectedCalendarDay = null;

    archivePreview.value = "";

    renderCalendar();
    renderReportHistory();
}

prevMonthButton.addEventListener("click", function() {

    changeCalendarMonth(-1);

});

nextMonthButton.addEventListener("click", function() {

    changeCalendarMonth(1);

});

showAllReportsButton.addEventListener("click", function() {

    selectedCalendarDay = null;

    archivePreview.value = "";

    renderCalendar();
    renderReportHistory();

});
// ======================================
// **. ПЕРВОНАЧАЛЬНЫЙ ЗАПУСК ФУНКЦИЙ
// ======================================

loadDirectionsFromStorage();

checkDailyReset();

renderDirections();

renderDirectionSelect();

renderCurrentDate();

generateReport();

loadReportHistoryFromStorage();

renderReportHistory();

setCurrentMonth();

renderMonthlyStatistics();

renderCalendar();


// Автоматическая проверка рабочего дня

setInterval(function() {

    checkDailyReset();
    renderCurrentDate();

}, 10000);


window.addEventListener("focus", function() {

    checkDailyReset();
    renderCurrentDate();

});


// ======================================
// РЕГИСТРАЦИЯ SERVICE WORKER
// ======================================

if ("serviceWorker" in navigator) {

    window.addEventListener("load", async function() {

        try {

            const registration =
                await navigator.serviceWorker.register(
                    "./service-worker.js"
                );

            console.log(
                "Service Worker зарегистрирован:",
                registration.scope
            );

        } catch (error) {

            console.error(
                "Ошибка регистрации Service Worker:",
                error
            );

        }

    });

}
