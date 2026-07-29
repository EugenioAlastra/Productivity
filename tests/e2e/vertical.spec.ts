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
  ).toBe(70);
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
        name: /Dictate transactions|Dictar movimientos/,
      }),
    ).toBeVisible();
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

test("dictado financiero interpreta texto y exige confirmación", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Dictate transactions|Dictar movimientos/ })
    .click();
  await page
    .getByLabel(/Dictated or typed text|Texto dictado o escrito/)
    .fill("Gasté 10.000 pesos en comida y recibí 100.000 pesos del sueldo");
  await expect(page.getByLabel(/Amount|Importe/)).toHaveCount(0);
  await page
    .getByRole("button", {
      name: /Interpret transactions|Interpretar movimientos/,
    })
    .click();
  await expect(page.getByLabel(/Amount|Importe/)).toHaveCount(2);
  await page.getByRole("button", { name: /Cancel|Cancelar/ }).click();
  await expect(page.getByText(/90[.,]000/)).toHaveCount(0);
});

test("dictado financiero muestra, edita y guarda diez movimientos", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Dictate transactions|Dictar movimientos/ })
    .click();
  await page
    .getByLabel(/Dictated or typed text|Texto dictado o escrito/)
    .fill(
      [
        "Recibí 10 mil de salario",
        "gasté 1 mil en comida",
        "me regalaron 2 mil",
        "pagué 3 mil en combustible",
        "vendí algo por 4 mil",
        "compré café por 5 mil",
        "me depositaron 6 mil",
        "aboné 7 mil en comida",
        "gané 8 mil",
        "desembolsé 9 mil en ropa",
      ].join("; "),
    );
  await page
    .getByRole("button", {
      name: /Interpret transactions|Interpretar movimientos/,
    })
    .click();
  await expect(
    page.getByText(/10 (transactions detected|movimientos detectados)/),
  ).toBeVisible();
  const amounts = page.getByLabel(/Amount|Importe/);
  await expect(amounts).toHaveCount(10);
  await amounts.nth(5).fill("5500");
  await expect(amounts).toHaveCount(10);
  await page
    .getByRole("button", { name: /Confirm all|Confirmar todos/ })
    .click();
  await page
    .getByRole("button", { name: /Finance|Finanzas/ })
    .last()
    .click();
  await expect(page.locator(".stat-row")).toHaveCount(10);
});

test("Goals usa selector trimestral y objetivos sin peso editable", async ({
  page,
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
  const viewport = page.viewportSize();
  expect(wheelBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(wheelBox!.width).toBeLessThanOrEqual(viewport!.width);
  expect(Math.abs(wheelBox!.width - wheelBox!.height)).toBeLessThan(2);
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
