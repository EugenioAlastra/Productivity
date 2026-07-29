import { expect, test, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/");
  await page.getByLabel(/Nombre o apodo|Name or nickname/).fill("Alex");
  await page.getByLabel(/Primera área|First area/).fill("Estudios");
  await page
    .getByLabel(/Resultado final|Quarterly final/)
    .fill("Cerrar el trimestre con avances concretos");
  await page
    .getByRole("button", { name: /Entrar a Productivity|Enter Productivity/ })
    .click();
  await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
}

async function openMore(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: /Más|More/ }).click();
}

async function addAreaWithGoal(page: Page, area: string, goal: string) {
  await page.getByRole("button", { name: /Add area|Añadir área/ }).click();
  await page.getByLabel(/Nombre|Name/).fill(area);
  await page
    .getByLabel(/Resultado final|Quarterly final/)
    .fill(`Resultado de ${area}`);
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page.locator(".area-card", { hasText: area }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  await page.getByLabel(/Nombre|Name/).fill(goal);
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page
    .getByRole("button", { name: /All areas|Todas las áreas/ })
    .click();
}

async function addMovement(
  page: Page,
  type: "income" | "expense",
  amount: string,
  category: string,
  classification: "fixed" | "variable" | "smallExpense" | "occasional" = "variable",
) {
  await page
    .getByRole("button", { name: /Add transaction|Registrar movimiento/ })
    .click();
  await page.getByLabel(/Type|Tipo/).selectOption(type);
  await page.getByLabel(/Amount|Importe/).fill(amount);
  await page.getByLabel(/Category|Categoría/).fill(category);
  await page.getByLabel(/Classification|Clasificación/).selectOption(classification);
  await page.getByLabel(/Description|Descripción/).fill(category);
  await page
    .getByRole("button", { name: /Confirm transaction|Confirmar movimiento/ })
    .click();
}

test("navegación simplificada no expone Tasks, Calendar ni Google", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await expect(
    page.getByRole("button", {
      name: /Tasks|Tareas|Calendar|Calendario|Google/,
    }),
  ).toHaveCount(0);
  await openMore(page, isMobile);
  await expect(
    page.getByRole("button", { name: /Goals|Objetivos/ }).last(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Finance|Finanzas/ }),
  ).toBeVisible();
});

test("onboarding móvil persiste sin randomUUID y mantiene estados vacíos", async ({
  browser,
  isMobile,
}) => {
  test.skip(isMobile, "Los viewports móviles explícitos se prueban una sola vez");
  for (const viewport of [
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 412, height: 915 },
  ]) {
    const context = await browser.newContext({ viewport });
    await context.addInitScript(() => {
      Object.defineProperty(Crypto.prototype, "randomUUID", {
        configurable: true,
        value: undefined,
      });
    });
    const page = await context.newPage();
    await page.goto("/");
    await page.getByLabel(/Nombre o apodo|Name or nickname/).fill("Alex");
    await page.getByLabel(/Primera área|First area/).fill("Estudios");
    await page
      .getByLabel(/Resultado final|Quarterly final/)
      .fill("Avanzar durante el trimestre");
    await page
      .getByRole("button", {
        name: /Entrar a Productivity|Enter Productivity/,
      })
      .dblclick();
    await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
    await expect(
      page.getByText(/No hay hábitos|No habits|There are no habits/),
    ).toBeVisible();
    await page.getByRole("button", { name: /Goals|Objetivos/ }).click();
    await expect(
      page.locator(".area-card", { hasText: "Estudios" }),
    ).toHaveCount(1);
    await page.getByRole("button", { name: /Today|Hoy/ }).click();
    await page.reload();
    await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /Entrar a Productivity|Enter Productivity/,
      }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width);
    await context.close();
  }
});

test("un error de guardado se informa y permite reintentar sin duplicar", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const originalPut = IDBObjectStore.prototype.put;
    let failed = false;
    IDBObjectStore.prototype.put = function (value, ...parameters) {
      if (
        !failed &&
        typeof value === "object" &&
        value !== null &&
        "onboardingDone" in value &&
        value.onboardingDone === true
      ) {
        failed = true;
        throw new DOMException("Simulated write failure", "UnknownError");
      }
      return originalPut.call(this, value, ...parameters);
    };
  });
  await page.goto("/");
  await page.getByLabel(/Nombre o apodo|Name or nickname/).fill("Alex");
  await page.getByLabel(/Primera área|First area/).fill("Estudios");
  await page
    .getByRole("button", { name: /Entrar a Productivity|Enter Productivity/ })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: /Entrar a Productivity|Enter Productivity/,
    }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: /Entrar a Productivity|Enter Productivity/ })
    .click();
  await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  await expect(page.locator(".area-card", { hasText: "Estudios" })).toHaveCount(
    1,
  );
});

test("la compilación PWA registra y controla la sesión", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "El service worker se valida una sola vez");
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
    )
    .toBeGreaterThan(0);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
});

test("migra una instalación del esquema anterior y abre Today", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "La migración se valida una sola vez");
  await page.route("**/*", (route) =>
    route.fulfill({ contentType: "text/html", body: "<main>setup</main>" }),
  );
  await page.goto("/");
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("productivity-local", 50);
        request.onupgradeneeded = () => {
          const database = request.result;
          for (const name of [
            "profiles",
            "quarters",
            "areas",
            "projects",
            "tasks",
            "habits",
            "habitLogs",
            "calendarEvents",
            "focusSessions",
            "milestones",
            "areaQuarterPlans",
            "monthlyLifeReviews",
            "monthlyAreaRatings",
            "workoutRoutines",
            "exerciseSessions",
            "sleepLogs",
            "nutritionLogs",
            "wellbeingLogs",
            "financialCategories",
            "financialTransactions",
            "budgets",
            "financialGoals",
            "areaProgressSnapshots",
          ])
            database.createObjectStore(name, { keyPath: "id" });
          const now = new Date();
          const quarter = `${now.getFullYear()}-Q${Math.floor(now.getMonth() / 3) + 1}`;
          request.transaction!.objectStore("profiles").put({
            id: "local-user",
            nickname: "Migrado",
            onboardingDone: true,
            setupVersion: 2,
            theme: "dark",
            accent: "#c7a75a",
            language: "es",
            notificationsEnabled: true,
          });
          request.transaction!.objectStore("areas").put({
            id: "legacy-area",
            quarterId: quarter,
            year: now.getFullYear(),
            name: "Área anterior",
            desiredState: "Continuar",
            color: "#c7a75a",
            archived: false,
            createdAt: now.toISOString(),
          });
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          request.result.close();
          resolve();
        };
      }),
  );
  await page.unroute("**/*");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Migrado/ })).toBeVisible();
  await page.getByRole("button", { name: /Objetivos|Goals/ }).last().click();
  await expect(
    page.locator(".area-card", { hasText: "Área anterior" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          const request = indexedDB.open("productivity-local");
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const version = request.result.version;
            request.result.close();
            resolve(version);
          };
        }),
    ),
  ).toBe(80);
});

test("Today completa y desmarca únicamente hábitos programados", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Create habit|Crear hábito/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Leer");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  const habit = page.getByRole("button", { name: /Leer/ });
  await habit.click();
  await expect(habit).toHaveClass(/done/);
  await habit.click();
  await expect(habit).not.toHaveClass(/done/);
});

test("Habits muestra historial 0%, parcial, completo y marcado retrospectivo", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Habits|Hábitos/ })
    .last()
    .click();
  for (const name of ["Leer", "Entrenar"]) {
    await page.getByRole("button", { name: /Add habit|Añadir hábito/ }).click();
    await page.getByLabel(/Nombre|Name/).fill(name);
    await page.getByRole("button", { name: /Guardar|Save/ }).click();
  }
  const chart = page.locator(".habit-history");
  await expect(chart.locator(".habit-history-point").last()).toHaveAttribute(
    "aria-label",
    /0\/2.*0%/,
  );
  await page.locator(".habit-quick", { hasText: "Leer" }).click();
  await expect(chart.locator(".habit-history-point").last()).toHaveAttribute(
    "aria-label",
    /1\/2.*50%/,
  );
  await page.locator(".habit-quick", { hasText: "Entrenar" }).click();
  await expect(chart.locator(".habit-history-point").last()).toHaveAttribute(
    "aria-label",
    /2\/2.*100%/,
  );

  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("productivity-local");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("habits", "readwrite");
      const store = transaction.objectStore("habits");
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        cursor.update({ ...cursor.value, createdAt: "2026-07-01T00:00:00Z" });
        cursor.continue();
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });
  await page.reload();
  await page
    .getByRole("button", { name: /Habits|Hábitos/ })
    .last()
    .click();
  await page.getByRole("button", { name: /Previous day|Día anterior/ }).click();
  await page.locator(".habit-quick", { hasText: "Leer" }).click();
  await expect(page.locator(".habit-history-point").nth(-2)).toHaveAttribute(
    "aria-label",
    /1\/2.*50%/,
  );
});

test("Today conserva proporciones de escritorio y se apila sin desbordar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await onboard(page);
  const habits = page.locator(".today-habits");
  const finance = page.locator(".finance-summary");
  const overall = page.locator(".overall-summary");
  const [habitsBox, financeBox, overallBox, wheelBox] = await Promise.all([
    habits.boundingBox(),
    finance.boundingBox(),
    overall.boundingBox(),
    overall.locator("svg").boundingBox(),
  ]);
  expect(habitsBox).not.toBeNull();
  expect(financeBox).not.toBeNull();
  expect(overallBox).not.toBeNull();
  expect(wheelBox).not.toBeNull();
  expect(Math.abs(habitsBox!.height - (financeBox!.height + overallBox!.height + 14))).toBeLessThan(3);
  expect(financeBox!.height / habitsBox!.height).toBeGreaterThan(0.37);
  expect(financeBox!.height / habitsBox!.height).toBeLessThan(0.46);
  expect(wheelBox!.width).toBeGreaterThan(280);

  for (const width of [320, 360, 390, 412, 430]) {
    await page.setViewportSize({ width, height: 900 });
    const [mobileHabits, mobileFinance, mobileOverall, mobileWheel] =
      await Promise.all([
        habits.boundingBox(),
        finance.boundingBox(),
        overall.boundingBox(),
        overall.locator("svg").boundingBox(),
      ]);
    const pageWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(pageWidth).toBeLessThanOrEqual(width);
    expect(mobileHabits!.y).toBeLessThan(mobileFinance!.y);
    expect(mobileFinance!.y).toBeLessThan(mobileOverall!.y);
    expect(mobileWheel!.width).toBeLessThanOrEqual(mobileOverall!.width);
    expect(Math.abs(mobileWheel!.width - mobileWheel!.height)).toBeLessThan(2);
    await expect(
      finance.getByRole("button", {
        name: /Add transaction|Registrar movimiento/,
      }),
    ).toBeVisible();
  }
});

test("Today registra finanzas manualmente y actualiza el mes", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Add transaction|Registrar movimiento/ })
    .click();
  await page.getByLabel(/Importe|Amount/).fill("1250");
  await page
    .getByRole("button", { name: /Confirmar movimiento|Confirm transaction/ })
    .click();
  await expect(page.getByText(/1[.,]250/).first()).toBeVisible();
  const metrics = page.locator(".compact-metrics .metric");
  await expect(metrics).toHaveCount(3);
  const metricLayout = await metrics.evaluateAll((items) =>
    items.map((item) => {
      const label = item.querySelector("span")!.getBoundingClientRect();
      const value = item.querySelector("strong")!.getBoundingClientRect();
      return { labelTop: label.top, valueTop: value.top, width: item.clientWidth };
    }),
  );
  expect(new Set(metricLayout.map((item) => Math.round(item.labelTop))).size).toBe(
    1,
  );
  expect(new Set(metricLayout.map((item) => Math.round(item.valueTop))).size).toBe(
    1,
  );
  expect(new Set(metricLayout.map((item) => item.width)).size).toBe(1);
});

test("Finance actualiza gráficos y patrimonio USD sin mezclar monedas", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Finance|Finanzas/ })
    .last()
    .click();

  await addMovement(page, "expense", "100", "Comida", "fixed");
  await addMovement(page, "expense", "300", "Transporte", "smallExpense");
  await addMovement(page, "income", "1000", "Sueldo", "fixed");

  const incomeChart = page
    .locator(".finance-chart")
    .filter({ has: page.getByRole("heading", { name: /Income distribution|Distribución de ingresos/ }) });
  const expenseChart = page
    .locator(".finance-chart")
    .filter({ has: page.getByRole("heading", { name: /Expense distribution|Distribución de gastos/ }) });
  await expect(incomeChart.getByRole("button", { name: /Fixed|Fijo/ })).toBeVisible();
  await expect(incomeChart.locator(".donut-segment")).toHaveCount(1);
  await expect(incomeChart.locator(".donut-segment")).toHaveAttribute(
    "stroke-dasharray",
    "100 0",
  );
  await expect(expenseChart.locator(".donut-segment")).toHaveCount(2);
  await expect(expenseChart.getByRole("button", { name: /Fixed.*25%|Fijo.*25%/ })).toBeVisible();
  await expect(expenseChart.getByRole("button", { name: /Ant expense.*75%|Gasto hormiga.*75%/ })).toBeVisible();

  const movements = page
    .locator("section.panel")
    .filter({ has: page.getByRole("heading", { name: /Transactions|Movimientos/ }) });
  if (!isMobile)
    await expect(movements.getByRole("columnheader")).toHaveCount(5);
  const foodRow = movements.locator(".transaction-row", { hasText: "100" });
  await foodRow.getByRole("button", { name: /Edit|Editar/ }).click();
  await page.getByLabel(/Amount|Importe/).fill("200");
  await page.getByLabel(/Category|Categoría/).fill("Alimentos");
  await page.getByLabel(/Description|Descripción/).fill("Alimentos");
  await page
    .getByRole("button", { name: /Confirm transaction|Confirmar movimiento/ })
    .click();
  await expect(expenseChart.getByRole("button", { name: /Fixed.*40%|Fijo.*40%/ })).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await movements
    .locator(".transaction-row", { hasText: "300" })
    .getByRole("button", { name: /Delete|Eliminar/ })
    .click();
  await expect(expenseChart.getByRole("button", { name: /Ant expense|Gasto hormiga/ })).toHaveCount(0);

  await page.getByLabel(/USD savings|Dólares ahorrados/).fill("1200");
  await page.locator(".usd-holdings").getByRole("button", { name: /Save|Guardar/ }).click();
  await page.getByRole("button", { name: /Add investment|Añadir inversión/ }).click();
  await page.getByLabel(/Name|Nombre/).fill("ETF global");
  await page.getByLabel(/Invested capital|Capital invertido/).fill("500");
  await page.getByLabel(/Current value|Valor actual/).fill("575");
  await page.locator(".modal").getByRole("button", { name: /Save|Guardar/ }).click();
  const holdings = page.locator(".usd-holdings");
  await expect(holdings.locator(".holdings-metrics .metric")).toHaveCount(3);
  await expect(holdings.getByText("ETF global")).toBeVisible();
  await expect(holdings.getByText(/USD 1[.,]775/)).toBeVisible();
  const investmentRow = holdings.locator(".stat-row", { hasText: "ETF global" });
  await investmentRow.getByRole("button", { name: /Edit|Editar/ }).click();
  await page.getByLabel(/Current value|Valor actual/).fill("600");
  await page.locator(".modal").getByRole("button", { name: /Save|Guardar/ }).click();
  await expect(holdings.getByText(/USD 1[.,]800/)).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await investmentRow
    .getByRole("button", { name: /Delete|Eliminar/ })
    .click();
  await expect(holdings.getByText(/No investments recorded|Sin inversiones registradas/)).toBeVisible();
  await expect(holdings.getByText(/USD 1[.,]200\.00$/)).toHaveCount(2);

  const currentMonth = new Date().getMonth() + 1;
  const emptyMonth = currentMonth === 1 ? 2 : 1;
  await expect(page.locator(".month-strip button").first()).not.toHaveText("01");
  await page.locator(".month-strip button").nth(emptyMonth - 1).click();
  await expect(page.getByText(/No income recorded|Sin ingresos registrados/)).toBeVisible();
  await expect(page.getByText(/No expenses recorded|Sin gastos registrados/)).toBeVisible();
  const selectedYear = Number(await page.locator(".year-nav strong").textContent());
  await page.getByRole("button", { name: /Next year|Año siguiente/ }).click();
  await expect(page.locator(".year-nav strong")).toHaveText(String(selectedYear + 1));
  await page.getByRole("button", { name: /Current month|Mes actual/ }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  const chartBoxes = await page.locator(".finance-chart").evaluateAll((charts) =>
    charts.map((chart) => chart.getBoundingClientRect()),
  );
  expect(chartBoxes[1].top).toBeGreaterThan(chartBoxes[0].bottom);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("Goals usa selector trimestral y objetivos sin peso editable", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Goals|Objetivos/ })
    .last()
    .click();
  await expect(page.locator(".quarter-strip button")).toHaveCount(4);
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Aprobar examen");
  await expect(page.getByLabel(/Peso|Weight/)).toHaveCount(0);
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page
    .getByRole("button", { name: /Complete|Completar/, exact: true })
    .click();
  await expect(page.getByText("100%").first()).toBeVisible();
  await page
    .getByRole("button", { name: /Today|Hoy/ })
    .last()
    .click();
  const todayWheel = page.locator(".overall-summary .life-visualization");
  await expect(todayWheel).toBeVisible();
  await expect(todayWheel.locator(".radial-item")).toHaveCount(1);
  await expect(page.locator(".overall-summary")).not.toContainText(
    /Good|Bien|Actual progress|Progreso real|Expected progress|Progreso esperado|Difference|Diferencia|%/,
  );
  await page
    .getByRole("button", {
      name: /View full progress|Ver progreso completo/,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: /Progress by area|Progreso por áreas/,
    }),
  ).toBeVisible();
  const progressWheel = page.locator(
    ".life-visualization:not(.radar-compact)",
  );
  await expect(progressWheel).toBeVisible();
  await expect(progressWheel.locator(".radial-item")).toHaveCount(1);
  const wheelBox = await progressWheel.locator("svg").boundingBox();
  const wheelContainerBox = await progressWheel.boundingBox();
  const viewport = page.viewportSize();
  expect(wheelBox).not.toBeNull();
  expect(wheelContainerBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(wheelBox!.width).toBeLessThanOrEqual(viewport!.width);
  expect(Math.abs(wheelBox!.width - wheelBox!.height)).toBeLessThan(2);
  if (!isMobile)
    expect(wheelContainerBox!.y + wheelContainerBox!.height).toBeLessThanOrEqual(
      viewport!.height,
    );
});

test("la rueda adapta su representación a una, dos y tres áreas", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Goals|Objetivos/ })
    .last()
    .click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Meta estudios");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page
    .getByRole("button", { name: /All areas|Todas las áreas/ })
    .click();
  await addAreaWithGoal(page, "Salud", "Meta salud");
  await openMore(page, isMobile);
  await page
    .getByRole("button", { name: /Progress|Progreso/ })
    .last()
    .click();
  await expect(page.locator(".radial-item")).toHaveCount(2);
  await page
    .getByRole("button", { name: /Goals|Objetivos/ })
    .last()
    .click();
  await addAreaWithGoal(page, "Familia", "Meta familia");
  await openMore(page, isMobile);
  await page
    .getByRole("button", { name: /Progress|Progreso/ })
    .last()
    .click();
  await expect(page.locator(".radar:not(.radar-compact)")).toBeVisible();
  await expect(page.locator(".radar text")).toHaveCount(3);
});

test("idioma cambia inmediatamente y persiste", async ({ page, isMobile }) => {
  await onboard(page);
  await expect(page.locator(".sidebar .brand-small")).toHaveAttribute(
    "src",
    "/assets/productivity-symbol-ui.png",
  );
  await openMore(page, isMobile);
  await page.getByRole("button", { name: /Settings|Configuración/ }).click();
  if (!isMobile) {
    const sidebar = page.locator(".sidebar");
    await expect(sidebar.locator(".nav-button.active")).toHaveCount(1);
    const activeColors = await sidebar
      .locator(".nav-button.active")
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.color, style.backgroundColor];
      });
    expect(activeColors[0]).not.toBe(activeColors[1]);
  }
  await page.getByRole("button", { name: /Light|Claro/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  if (!isMobile)
    await expect(page.locator(".sidebar .nav-button.active")).toHaveCount(1);
  await page.getByLabel(/Language|Idioma/).selectOption("es");
  await expect(
    page.getByRole("heading", { name: "Configuración" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Oscuro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  if (!isMobile)
    await expect(page.locator(".sidebar .nav-button.active")).toHaveCount(1);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Objetivos" }).last(),
  ).toBeVisible();
  await expect(
    page.getByText(/Calendar|Calendario|Tasks|Tareas|Google/),
  ).toHaveCount(0);
});
