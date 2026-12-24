import { expect, test, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/");
  await page.getByLabel(/Nombre o apodo|Name or nickname/).fill("Alex");
  await page.getByLabel(/Primera área|First area/).fill("Estudios");
  await page
    .getByLabel(/Resultado final|Quarterly final/)
    .fill("Cerrar el trimestre con avances concretos");
  await page.getByRole("button", { name: /^(Continuar|Continue)$/ }).click();
  await page
    .getByRole("button", { name: /Entrar a Productivity|Enter Productivity/ })
    .click();
  await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
}

async function updateStoredProfile(
  page: Page,
  patch: Record<string, unknown>,
) {
  await page.evaluate(
    (profilePatch) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("productivity-signed-out");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction("profiles", "readwrite");
          const profiles = transaction.objectStore("profiles");
          const getProfile = profiles.get("local-user");
          getProfile.onerror = () => reject(getProfile.error);
          getProfile.onsuccess = () => {
            const nextProfile = { ...getProfile.result, ...profilePatch };
            if (profilePatch.financeOpeningBalanceOrigin === null)
              delete nextProfile.financeOpeningBalanceOrigin;
            profiles.put(nextProfile);
          };
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
    patch,
  );
}

async function openMore(page: Page, isMobile: boolean) {
  void page;
  void isMobile;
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

async function enterMovementAmount(page: Page, amount: string) {
  const amountInput = page.getByLabel(/Amount|Importe/);
  await amountInput.fill(amount);
}

async function addMovement(
  page: Page,
  type: "income" | "expense",
  amount: string,
  category: string,
  classification: "fixed" | "variable" | "smallExpense" | "occasional" = "variable",
  moneyKind: "cash" | "digital" = "digital",
) {
  await page
    .getByRole("button", { name: /Add transaction|Registrar movimiento/ })
    .click();
  await page
    .locator(".segmented-field")
    .filter({ hasText: /Type|Tipo/ })
    .getByRole("button", {
      name: type === "income" ? /Income|Ingreso/ : /Expense|Gasto/,
    })
    .click();
  await page
    .locator(".segmented-field")
    .filter({ hasText: /Money|Dinero/ })
    .getByRole("button", {
      name: moneyKind === "cash" ? /Cash|Efectivo/ : /Digital money|Dinero digital/,
    })
    .click();
  const classificationNames = {
    fixed: /Fixed|Fijo/,
    variable: /Variable/,
    smallExpense: /Ant expense|Gasto hormiga/,
    occasional: /Occasional|Eventual/,
  };
  await page
    .locator(".segmented-field")
    .filter({ hasText: /Classification|Clasificación/ })
    .getByRole("button", { name: classificationNames[classification] })
    .click();
  await enterMovementAmount(page, amount);
  await page.getByLabel(/Description|Descripción/).fill(category);
  await page
    .getByRole("button", { name: /Confirm transaction|Confirmar movimiento/ })
    .click();
}

test("navegación simplificada no expone Calendar ni Google", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await expect(
    page.getByRole("button", {
      name: /Calendar|Calendario|Google/,
    }),
  ).toHaveCount(0);
  await openMore(page, isMobile);
  await expect(
    page.getByRole("button", { name: /Goals|Objetivos/ }).last(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Finance|Finanzas/ }),
  ).toBeVisible();
  if (isMobile) {
    await expect(page.locator(".bottom-nav button")).toHaveCount(6);
    await expect(
      page.locator(".bottom-nav").getByRole("button", {
        name: /Progress|Progreso/,
      }),
    ).toBeVisible();
    await expect(
      page.locator(".mobile-settings-button"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /More|Más/ }),
    ).toHaveCount(0);
  }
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
    await page.getByRole("button", { name: /^(Continuar|Continue)$/ }).click();
    await page
      .getByRole("button", {
        name: /Entrar a Productivity|Enter Productivity/,
      })
      .dblclick();
    await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
    await expect(
      page.getByText(/Todavía no tenés hábitos|No habits yet/),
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

test("el onboarding crea un primer objetivo y hábitos opcionales", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel(/Nombre o apodo|Name or nickname/).fill("Alex");
  await page.getByLabel(/Primera área|First area/).fill("Salud");
  await page.getByRole("button", { name: /^(Continuar|Continue)$/ }).click();
  await page
    .getByLabel(/Primer objetivo|First goal/)
    .fill("Correr 10 km");
  await page.getByLabel(/^(Hábito|Habit) 1$/).fill("Caminar");
  await page.getByLabel(/^(Hábito|Habit) 2$/).fill("Estirar");
  await page
    .getByRole("button", { name: /Entrar a Productivity|Enter Productivity/ })
    .click();
  await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
  await expect(page.locator(".habit-quick", { hasText: "Caminar" })).toBeVisible();
  await expect(page.locator(".habit-quick", { hasText: "Estirar" })).toBeVisible();
  await page.locator(".next-up-toggle").click();
  await expect(page.locator(".next-up-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".next-up")).toContainText(/2/);
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  await page.locator(".area-card", { hasText: "Salud" }).click();
  await expect(page.getByText("Correr 10 km").first()).toBeVisible();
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
  await page.getByRole("button", { name: /^(Continuar|Continue)$/ }).click();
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
        const request = indexedDB.open("productivity-signed-out", 50);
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
          const request = indexedDB.open("productivity-signed-out");
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const version = request.result.version;
            request.result.close();
            resolve(version);
          };
        }),
    ),
  ).toBe(120);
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
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await expect(page.locator(".area-hero-habits")).toContainText("Leer");
});

test("Today marca todos los hábitos pendientes y permite deshacer", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Create habit|Crear hábito/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Leer");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page
    .locator(".sidebar nav:visible, .bottom-nav:visible")
    .getByRole("button", { name: /Habits|Hábitos/ })
    .click();
  await page.getByRole("button", { name: /Add habit|Añadir hábito/ }).click();
  await page.getByLabel(/Nombre|Name/).fill(
    "Entrenar al menos veinte o treinta minutos mirando videos, corriendo o caminando con alguien",
  );
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page
    .locator(".sidebar nav:visible, .bottom-nav:visible")
    .getByRole("button", { name: /Today|Hoy/ })
    .click();
  const done = page.locator(".today-habits .habit-quick.done");
  const markAll = page.getByRole("button", { name: /Mark all|Marcar todos/ });
  await page.locator(".today-habits .habit-quick", { hasText: "Leer" }).click();
  await expect(done).toHaveCount(1);
  // Un nombre largo no debe aplastar el cuadrado para marcar.
  const box = await page
    .locator(".today-habits .habit-quick", { hasText: "Entrenar" })
    .locator(".check-button")
    .boundingBox();
  expect(box!.width).toBeCloseTo(box!.height, 1);
  await markAll.click();
  await expect(done).toHaveCount(2);
  await expect(markAll).toHaveCount(0);
  await page.getByRole("button", { name: /Undo|Deshacer/ }).click();
  await expect(done).toHaveCount(1);
  await expect(done).toContainText("Leer");
  await expect(markAll).toBeVisible();
});

test("Habits muestra historial 0%, parcial, completo y marcado retrospectivo", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Habits|Hábitos/ })
    .last()
    .click();
  await expect(
    page.getByRole("button", { name: /Previous categories|Categorías anteriores/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Next categories|Categorías siguientes/ }),
  ).toBeVisible();
  await expect(page.locator(".habit-filters")).toHaveCSS("scrollbar-width", "none");
  for (const name of ["Leer", "Entrenar"]) {
    await page.getByRole("button", { name: /Add habit|Añadir hábito/ }).click();
    await page.getByLabel(/Nombre|Name/).fill(name);
    await page.getByRole("button", { name: /Guardar|Save/ }).click();
  }
  const chart = page.locator(".habit-history");
  await expect(
    chart.getByRole("button", {
      name: /Scroll history backward|Desplazar historial hacia atrás/,
    }),
  ).toBeVisible();
  await expect(
    chart.getByRole("button", {
      name: /Scroll history forward|Desplazar historial hacia adelante/,
    }),
  ).toBeVisible();
  await expect(chart.locator(".habit-history-scroll")).toHaveCSS(
    "scrollbar-width",
    "none",
  );
  await expect.poll(async () => {
    const scroll = await chart.locator(".habit-history-scroll").boundingBox();
    const today = await chart
      .locator(".habit-history-date:not(.future)")
      .last()
      .boundingBox();
    if (!scroll || !today) return Number.POSITIVE_INFINITY;
    return Math.abs(
      today.x + today.width / 2 - (scroll.x + scroll.width / 2),
    );
  }).toBeLessThan(30);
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
  await expect(page.locator(".current-streak-counter")).toHaveAccessibleName(
    /Streak: 1/,
  );
  await expect(page.locator(".best-streak-counter")).toHaveAccessibleName(
    /Best streak: 1/,
  );
  const [currentStreakBox, bestStreakBox] = await Promise.all([
    page.locator(".current-streak-counter").boundingBox(),
    page.locator(".best-streak-counter").boundingBox(),
  ]);
  expect(currentStreakBox).not.toBeNull();
  expect(bestStreakBox).not.toBeNull();
  expect(currentStreakBox!.x + currentStreakBox!.width).toBeLessThanOrEqual(
    bestStreakBox!.x,
  );

  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("productivity-signed-out");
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
  await expect(page.locator(".current-streak-counter")).toHaveAccessibleName(
    /Streak: 1/,
  );
  await page.locator(".habit-quick", { hasText: "Entrenar" }).click();
  await expect(page.locator(".current-streak-counter")).toHaveAccessibleName(
    /Streak: 2/,
  );
  await expect(page.locator(".best-streak-counter")).toHaveAccessibleName(
    /Best streak: 2/,
  );
  await page
    .locator(".sidebar nav:visible, .bottom-nav:visible")
    .getByRole("button", { name: /Today|Hoy/ })
    .click();
  await expect(
    page.locator(".today-habits .current-streak-counter"),
  ).toHaveAccessibleName(/Streak: 2/);
  await expect(
    page.locator(".today-habits .best-streak-counter"),
  ).toHaveAccessibleName(/Best streak: 2/);
  await page
    .locator(".sidebar nav:visible, .bottom-nav:visible")
    .getByRole("button", { name: /Habits|Hábitos/ })
    .click();
  for (const name of ["Leer", "Entrenar"]) {
    await page
      .locator(".habit-managed-row", { hasText: name })
      .getByRole("button", { name: /Edit|Editar/ })
      .click();
    await page.getByRole("button", { name: /Delete|Eliminar/ }).click();
  }
  await expect(page.locator(".current-streak-counter")).toHaveAccessibleName(
    /Streak: 0/,
  );
  await expect(page.locator(".best-streak-counter")).toHaveAccessibleName(
    /Best streak: 2/,
  );
  const documentWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(documentWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("Weekly count limita la selección opcional de días", async ({ page }) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Habits|Hábitos/ })
    .last()
    .click();
  await page.getByRole("button", { name: /Add habit|Añadir hábito/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Entrenar días elegidos");
  await page
    .getByLabel(/Frecuencia|Frequency/)
    .selectOption("weekly-count");
  const timesPerWeek = page.getByLabel(/Veces por semana|Times per week/);
  await expect(timesPerWeek).toHaveValue("");
  await timesPerWeek.fill("2");
  await expect(timesPerWeek).toHaveValue("2");

  const days = page.locator(".weekly-days-buttons button");
  await expect(days).toHaveCount(7);
  await days.nth(0).click();
  await days.nth(2).click();
  await expect(days.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(days.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(days.nth(1)).toBeDisabled();

  await timesPerWeek.fill("1");
  await expect(timesPerWeek).toHaveValue("1");
  await expect(days.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(days.nth(2)).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
});

test("Today conserva proporciones de escritorio y se apila sin desbordar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await onboard(page);
  const habits = page.locator(".today-habits");
  const finance = page.locator(".finance-summary");
  const overall = page.locator(".overall-summary");
  // Wait for the wheel with the onboarded area, not the empty placeholder.
  await expect(
    overall.getByRole("img", { name: /Estudios|Studies/ }),
  ).toBeVisible();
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
  const coloredAmount = finance
    .locator(".finance-balance-metrics .metric strong")
    .first();
  const balanceAmount = finance
    .locator(".finance-balance-metrics .metric.balance strong")
    .first();
  const [coloredFontSize, balanceFontSize] = await Promise.all([
    coloredAmount.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    ),
    balanceAmount.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    ),
  ]);
  expect(balanceFontSize / coloredFontSize).toBeGreaterThan(1.24);
  expect(balanceFontSize / coloredFontSize).toBeLessThan(1.26);
  for (const index of [2, 3]) {
    const amount = finance.locator(".finance-balance-metrics .metric strong").nth(index);
    const lineMetrics = await amount.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight),
    }));
    expect(lineMetrics.height).toBeLessThan(lineMetrics.lineHeight * 1.3);
  }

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
    const quickAdd = page.locator(".today-quick-actions").getByRole("button", {
      name: /Add transaction|Registrar movimiento/,
    });
    await expect(quickAdd).toBeVisible();
    const quickBox = await quickAdd.boundingBox();
    expect(quickBox!.y).toBeLessThan(mobileHabits!.y);
    expect(quickBox!.y + quickBox!.height).toBeLessThan(900 - 80);
  }
});

test("Today mueve hábitos cumplidos debajo del separador y conserva su área", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Create habit|Crear hábito/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Leer para separar");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  const panel = page.locator(".today-habits");
  const pending = panel.locator(".today-habit-section").first().locator(".habit-quick").first();
  const habitName = (await pending.locator("strong").textContent())!;
  const areaName = (await pending.locator("xpath=ancestor::*[contains(@class, 'habit-today-group')]/h3").textContent())!;

  await expect(panel.locator(".completed-habits-divider")).toHaveCount(0);
  await pending.click();

  const completed = panel.locator(".completed-habits-section");
  await expect(completed.locator(".completed-habits-divider")).toHaveText(
    /Completed|Completados/,
  );
  await expect(completed.locator(".habit-quick", { hasText: habitName })).toHaveClass(/done/);
  await expect(completed.locator(".habit-today-group", { hasText: habitName }).locator("h3")).toHaveText(areaName);
  await expect(panel.getByText(/To be completed|Por completar/i)).toHaveCount(0);
});

test("Today registra finanzas manualmente y actualiza el mes", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Add transaction|Registrar movimiento/ })
    .click();
  await expect(page.getByLabel(/Importe|Amount/)).toHaveCount(0);
  await page.getByRole("button", { name: /Income|Ingreso/ }).click();
  await expect(page.getByLabel(/Importe|Amount/)).toHaveCount(0);
  await page.getByRole("button", { name: /Cash|Efectivo/ }).click();
  await expect(page.getByLabel(/Importe|Amount/)).toHaveCount(0);
  await page.getByRole("button", { name: /Occasional|Eventual/ }).click();
  const amount = page.getByLabel(/Importe|Amount/);
  if (isMobile) {
    await expect(amount).toBeEditable();
    await expect(amount).toHaveAttribute("inputmode", "decimal");
    await amount.click();
    await expect(page.locator(".calculator-display")).toHaveCount(0);
    await page.getByRole("button", { name: /Open calculator|Abrir calculadora/ }).click();
    const keypad = page.locator(".calculator-keys");
    await expect(keypad.getByRole("button")).toHaveText([
      "C", "()", "%", "÷",
      "7", "8", "9", "×",
      "4", "5", "6", "−",
      "1", "2", "3", "+",
      "0", ".", "⌫", "=",
    ]);
    const equals = keypad.getByRole("button", { name: /Use result|Usar resultado/ });
    const [equalsColor, calculatorColor] = await Promise.all([
      equals.evaluate((element) => getComputedStyle(element).color),
      page.locator(".modal").last().evaluate((element) => getComputedStyle(element).backgroundColor),
    ]);
    expect(equalsColor).toBe(calculatorColor);
    for (const key of ["()", "1", "0", "0", "0", "+", "5", "0", "0", "()", "−", "2", "5", "0"])
      await keypad.getByRole("button", { name: key, exact: true }).click();
  } else {
    await page.getByRole("button", { name: /Open calculator|Abrir calculadora/ }).click();
    await page.locator(".calculator-display").fill("(1000 + 500) - 250");
  }
  await page.getByRole("button", { name: /Use result|Usar resultado/ }).click();
  await expect(amount).toHaveValue("1250");
  await page
    .getByRole("button", { name: /Confirmar movimiento|Confirm transaction/ })
    .click();
  await expect(page.getByText(/1[.,]250/).first()).toBeVisible();
  const metrics = page.locator(".compact-metrics .metric");
  await expect(metrics).toHaveCount(4);
  const metricLayout = await metrics.evaluateAll((items) =>
    items.map((item) => {
      const label = item.querySelector("span")!.getBoundingClientRect();
      const value = item.querySelector("strong")!.getBoundingClientRect();
      return { labelTop: label.top, valueTop: value.top, width: item.clientWidth };
    }),
  );
  expect(new Set(metricLayout.map((item) => Math.round(item.labelTop))).size).toBe(
    isMobile ? 2 : 1,
  );
  expect(new Set(metricLayout.map((item) => Math.round(item.valueTop))).size).toBe(
    isMobile ? 2 : 1,
  );
  const metricWidths = metricLayout.map((item) => item.width);
  expect(Math.max(...metricWidths) - Math.min(...metricWidths)).toBeLessThan(2);
});

test("la clasificación de un movimiento nuevo nunca se completa sola", async ({
  page,
}) => {
  await onboard(page);
  await addMovement(page, "expense", "1500", "Alquiler", "fixed", "cash");
  await page
    .getByRole("button", { name: /Add transaction|Registrar movimiento/ })
    .click();
  await page.getByRole("button", { name: /Expense|Gasto/ }).click();
  await expect(
    page.locator(".segmented-field").filter({ hasText: /Money|Dinero/ }).locator("button[aria-pressed=true]"),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /Cash|Efectivo/ }).click();
  const classification = page
    .locator(".segmented-field")
    .filter({ hasText: /Classification|Clasificación/ });
  await expect(classification).toBeVisible();
  await expect(classification.locator("button[aria-pressed=true]")).toHaveCount(0);
});

test("usuarios nuevos comienzan en cero y los saldos existentes se conservan", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Finance|Finanzas/ })
    .last()
    .click();

  const financeMetrics = page.locator(".finance-balance-metrics .metric");
  await expect(financeMetrics.filter({ hasText: /Cash|Efectivo/ })).toContainText(
    /(?:ARS\s*)?0/,
  );
  await expect(
    financeMetrics.filter({ hasText: /Digital money|Dinero digital/ }),
  ).toContainText(/(?:ARS\s*)?0/);

  const existingBalances = {
    cashOpeningBalanceMinor: 8_765_400,
    digitalOpeningBalanceMinor: 12_345_600,
  };
  await updateStoredProfile(page, {
    ...existingBalances,
    financeOpeningBalanceRevision: 2,
  });

  await page.reload();
  await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
  await page
    .getByRole("button", { name: /Finance|Finanzas/ })
    .last()
    .click();
  await expect(financeMetrics.filter({ hasText: /Cash|Efectivo/ })).toContainText(
    /87[.,]654/,
  );
  await expect(
    financeMetrics.filter({ hasText: /Digital money|Dinero digital/ }),
  ).toContainText(/123[.,]456/);
});

test("un perfil nuevo contaminado puede confirmar el inicio en cero", async ({
  page,
}) => {
  await onboard(page);
  await updateStoredProfile(page, {
    cashOpeningBalanceMinor: 2_468_000,
    digitalOpeningBalanceMinor: 12_985_000,
    financeOpeningBalanceAt: "2026-08-25T21:00:00.000Z",
    financeOpeningBalanceRevision: 2,
    financeOpeningBalanceOrigin: null,
  });

  await page.reload();
  await expect(page.getByText(/Saldos heredados|Inherited balances/)).toBeVisible();
  await page
    .getByRole("button", { name: /Empezar en cero|Start at zero/ })
    .click();
  await expect(page.getByText(/Saldos heredados|Inherited balances/)).toHaveCount(0);
  await expect(
    page.getByRole("status").getByRole("button", { name: /Deshacer|Undo/ }),
  ).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<{ cash: number; digital: number; origin?: string }>(
            (resolve, reject) => {
              const request = indexedDB.open("productivity-signed-out");
              request.onerror = () => reject(request.error);
              request.onsuccess = () => {
                const database = request.result;
                const transaction = database.transaction("profiles", "readonly");
                const getProfile = transaction.objectStore("profiles").get("local-user");
                getProfile.onerror = () => reject(getProfile.error);
                getProfile.onsuccess = () => {
                  resolve({
                    cash: getProfile.result.cashOpeningBalanceMinor,
                    digital: getProfile.result.digitalOpeningBalanceMinor,
                    origin: getProfile.result.financeOpeningBalanceOrigin,
                  });
                  database.close();
                };
              };
            },
          ),
      ),
    )
    .toEqual({ cash: 0, digital: 0, origin: "user-reset" });

  await page.reload();
  await expect(page.getByText(/Saldos heredados|Inherited balances/)).toHaveCount(0);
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

  await addMovement(page, "expense", "100", "Comida", "fixed", "cash");
  await addMovement(page, "expense", "300", "Transporte", "smallExpense");
  await addMovement(page, "income", "1000", "Sueldo", "fixed");

  const financeMetrics = page.locator(".finance-balance-metrics .metric");
  await expect(financeMetrics.filter({ hasText: /Cash|Efectivo/ })).toContainText(
    /-ARS\s*100/,
  );
  await expect(
    financeMetrics.filter({ hasText: /Digital money|Dinero digital/ }),
  ).toContainText(/700/);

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
  await expect(expenseChart.locator(".donut-segment").nth(0)).toHaveAttribute(
    "stroke",
    "#b07a58",
  );
  await expect(expenseChart.locator(".donut-segment").nth(1)).toHaveAttribute(
    "stroke",
    "#6c7fa3",
  );
  await expect(expenseChart.getByRole("button", { name: /Fixed.*25%|Fijo.*25%/ })).toBeVisible();
  await expect(expenseChart.getByRole("button", { name: /Ant expense.*75%|Gasto hormiga.*75%/ })).toBeVisible();

  const movements = page
    .locator("section.panel")
    .filter({ has: page.getByRole("heading", { name: /Transactions|Movimientos/ }) });
  if (!isMobile)
    await expect(movements.getByRole("columnheader")).toHaveCount(6);
  await expect(movements.locator(".transaction-date small")).toHaveCount(3);
  for (const time of await movements.locator(".transaction-date small").allTextContents())
    expect(time).toMatch(/^\d{2}:\d{2}$/);
  await expect(movements.locator(".transaction-row").nth(0)).toContainText("1,000");
  await expect(movements.locator(".transaction-row").nth(1)).toContainText("300");
  await expect(movements.locator(".transaction-row").nth(2)).toContainText("100");
  const foodRow = movements.locator(".transaction-row", { hasText: "100" });
  await foodRow.getByRole("button", { name: /Edit|Editar/ }).click();
  await enterMovementAmount(page, "200");
  await page.getByLabel(/Description|Descripción/).fill("Alimentos");
  await page
    .getByRole("button", { name: /Confirm transaction|Confirmar movimiento/ })
    .click();
  await expect(expenseChart.getByRole("button", { name: /Fixed.*40%|Fijo.*40%/ })).toBeVisible();

  await movements
    .locator(".transaction-row", { hasText: "300" })
    .getByRole("button", { name: /Delete|Eliminar/ })
    .click();
  await expect(expenseChart.getByRole("button", { name: /Ant expense|Gasto hormiga/ })).toHaveCount(0);
  // Deshacer restaura el movimiento y volver a eliminarlo lo quita.
  await page.getByRole("status").getByRole("button", { name: /Deshacer|Undo/ }).click();
  await expect(expenseChart.getByRole("button", { name: /Ant expense|Gasto hormiga/ })).toBeVisible();
  await movements
    .locator(".transaction-row", { hasText: "300" })
    .getByRole("button", { name: /Delete|Eliminar/ })
    .click();
  await expect(expenseChart.getByRole("button", { name: /Ant expense|Gasto hormiga/ })).toHaveCount(0);

  await page
    .getByLabel(/Digital USD savings|Ahorros USD digitales/)
    .fill("1200");
  await page
    .locator(".usd-holdings")
    .getByRole("button", { name: /Register|Registrar/ })
    .nth(1)
    .click();
  await page.getByLabel(/USD investments|Dólares invertidos/).fill("575");
  await page
    .locator(".usd-holdings")
    .getByRole("button", { name: /Register|Registrar/ })
    .nth(2)
    .click();
  const holdings = page.locator(".usd-holdings");
  await expect(holdings.locator(".holdings-metrics .metric")).toHaveCount(3);
  await expect(
    holdings.getByText(/Registered investment|Inversión registrada/),
  ).toHaveCount(0);
  await expect(holdings.getByText(/USD 1[.,]775/)).toBeVisible();
  await expect(holdings.getByText(/No investments recorded|Sin inversiones registradas/)).toBeVisible();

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
  const donutBox = await page.locator(".donut-chart").first().boundingBox();
  expect(chartBoxes[1].top).toBeGreaterThan(chartBoxes[0].bottom);
  expect(donutBox).not.toBeNull();
  expect(donutBox!.width).toBeGreaterThan(180);
  expect(donutBox!.height).toBeGreaterThan(180);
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
  await expect(page.locator(".goal-horizon-entry")).toHaveCount(3);
  await page.getByRole("button", { name: /Next week|Próxima semana/ }).click();
  await expect(
    page.getByRole("heading", { name: /Next week|Próxima semana/ }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.locator(".area-card", { hasText: "Estudios" })).toBeVisible();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Aprobar examen");
  const soon = new Date();
  soon.setDate(soon.getDate() + 3);
  await page.getByLabel("DD/MM/AAAA").fill(
    `${String(soon.getDate()).padStart(2, "0")}/${String(soon.getMonth() + 1).padStart(2, "0")}/${soon.getFullYear()}`,
  );
  await expect(page.getByLabel(/Avance real|Actual progress/)).toHaveCount(0);
  await expect(page.getByLabel(/Peso|Weight/)).toHaveCount(0);
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  // El avance no se carga a mano: sin tareas es completo o incompleto.
  await expect(page.locator(".roadmap-progress input")).toHaveCount(0);
  await expect(page.locator(".roadmap-progress")).toContainText("0%");
  await page.getByRole("button", { name: /All areas|Todas las áreas/ }).click();
  await page.getByRole("button", { name: /Next week|Próxima semana/ }).click();
  await page.getByRole("button", { name: /Aprobar examen/ }).click();
  await expect(page.locator(".roadmap-item", { hasText: "Aprobar examen" })).toBeFocused();
  await expect(page.locator(".area-hero")).not.toContainText(
    /Expected progress|Progreso esperado/,
  );
  await page
    .getByRole("button", { name: /Complete|Completar/, exact: true })
    .click();
  await expect(page.locator(".roadmap-progress")).toContainText("100%");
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

test("Goals permite consultar y restaurar objetivos archivados", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Objetivo recuperable");
  await expect(page.getByLabel("DD/MM/AAAA")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Open calendar|Abrir calendario/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page.getByRole("button", { name: /Archive|Archivar/ }).click();
  await page.getByRole("button", { name: /All areas|Todas las áreas/ }).click();
  await page
    .getByRole("button", {
      name: /View archived goals|Ver objetivos archivados/,
    })
    .click();
  await expect(page.getByText("Objetivo recuperable")).toBeVisible();
  await page.getByRole("button", { name: /Restore|Restaurar/ }).click();
  await expect(page.getByText(/There are no archived goals|No hay objetivos archivados/)).toBeVisible();
});

test("Goals muestra los tres meses del área y lista sus objetivos por día", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  const assignedDate = await page.evaluate(() => {
    const now = new Date();
    const middleMonth = Math.floor(now.getMonth() / 3) * 3 + 1;
    const date = new Date(now.getFullYear(), middleMonth, 15);
    const pad = (value: number) => String(value).padStart(2, "0");
    return {
      iso: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      display: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
    };
  });
  const addGoal = async (name: string) => {
    await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
    await page.getByLabel(/Nombre|Name/).fill(name);
    await page.getByLabel("DD/MM/AAAA").fill(assignedDate.display);
    await page.getByRole("button", { name: /Guardar|Save/ }).click();
  };

  await addGoal("Calendario uno");
  await addGoal("Calendario dos");
  await page
    .locator(".roadmap-item", { hasText: "Calendario uno" })
    .getByRole("button", { name: /Complete|Completar/, exact: true })
    .click();
  const companions = page.locator(".area-hero-companions");
  const calendarButton = companions.locator(":scope > .goal-calendar-toggle");
  await expect(calendarButton).toBeVisible();
  await expect(
    companions.locator(".area-hero-habits .goal-calendar-toggle"),
  ).toHaveCount(0);
  await expect(page.locator(".toolbar-actions .goal-calendar-toggle")).toHaveCount(0);
  const [buttonBox, habitsBox] = await Promise.all([
    calendarButton.boundingBox(),
    companions.locator(".area-hero-habits").boundingBox(),
  ]);
  expect(buttonBox).not.toBeNull();
  expect(habitsBox).not.toBeNull();
  expect(buttonBox!.x + buttonBox!.width).toBeLessThanOrEqual(habitsBox!.x);
  await calendarButton.click();

  const calendar = page.locator(".quarter-goal-calendar");
  await expect(calendar.locator(".goal-calendar-month")).toHaveCount(3);
  await expect(
    calendar.locator('[aria-current="date"] .goal-calendar-today-marker'),
  ).toHaveCount(1);
  const columnCount = await calendar.locator(".goal-calendar-months").evaluate(
    (element) => getComputedStyle(element).gridTemplateColumns.split(" ").length,
  );
  expect(columnCount).toBe(isMobile ? 1 : 3);

  const assignedDay = calendar.locator(
    `.goal-calendar-day[data-date="${assignedDate.iso}"]`,
  );
  await expect(assignedDay.locator(".goal-calendar-marker")).toContainText("1/2");
  await assignedDay.click();
  const detail = page.locator(".goal-date-dialog");
  await expect(detail.getByText("Calendario uno")).toBeVisible();
  await expect(detail.getByText("Calendario dos")).toBeVisible();
  await detail.locator(".goal-date-link", { hasText: "Calendario dos" }).click();
  await expect(
    page.locator(".roadmap-item", { hasText: "Calendario dos" }),
  ).toBeFocused();
});

test("Goals abre un calendario global y clasifica los objetivos del día por área", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  const assignedDate = await page.evaluate(() => {
    const now = new Date();
    const middleMonth = Math.floor(now.getMonth() / 3) * 3 + 1;
    const date = new Date(now.getFullYear(), middleMonth, 18);
    const pad = (value: number) => String(value).padStart(2, "0");
    return {
      iso: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      display: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
    };
  });
  const addGoal = async (name: string) => {
    await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
    await page.getByLabel(/Nombre|Name/).fill(name);
    await page.getByLabel("DD/MM/AAAA").fill(assignedDate.display);
    await page.getByRole("button", { name: /Guardar|Save/ }).click();
  };

  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await addGoal("Entrega de estudio");
  await page.getByRole("button", { name: /All areas|Todas las áreas/ }).click();
  await page.getByRole("button", { name: /Add area|Añadir área/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Trabajo");
  await page
    .getByLabel(/Resultado final|Quarterly final/)
    .fill("Cerrar proyectos importantes");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page.locator(".area-card", { hasText: "Trabajo" }).click();
  await addGoal("Entrega de trabajo");
  await page.getByRole("button", { name: /All areas|Todas las áreas/ }).click();

  await expect(page.locator(".goal-horizon-grid .goal-horizon-entry")).toHaveCount(3);
  await page.locator(".global-goal-calendar-entry").click();
  const calendar = page.locator(".global-goal-calendar");
  await expect(calendar.locator(".goal-calendar-month")).toHaveCount(3);
  await expect(
    calendar.locator('[aria-current="date"] .goal-calendar-today-marker'),
  ).toHaveCount(1);
  const columnCount = await calendar.locator(".goal-calendar-months").evaluate(
    (element) => getComputedStyle(element).gridTemplateColumns.split(" ").length,
  );
  expect(columnCount).toBe(isMobile ? 1 : 3);
  const assignedDay = calendar.locator(
    `.goal-calendar-day[data-date="${assignedDate.iso}"]`,
  );
  await expect(assignedDay.locator(".goal-calendar-marker")).toContainText("0/2");
  await assignedDay.click();

  const detail = page.locator(".goal-date-dialog");
  const studyGroup = detail.locator(".goal-date-area-group", {
    hasText: "Estudios",
  });
  const workGroup = detail.locator(".goal-date-area-group", {
    hasText: "Trabajo",
  });
  await expect(detail.locator(".goal-date-area-group")).toHaveCount(2);
  await expect(studyGroup).toContainText("Entrega de estudio");
  await expect(workGroup).toContainText("Entrega de trabajo");
  await workGroup
    .locator(".goal-date-link", { hasText: "Entrega de trabajo" })
    .click();
  await expect(page.locator(".area-hero")).toContainText("Trabajo");
  await expect(
    page.locator(".roadmap-item", { hasText: "Entrega de trabajo" }),
  ).toBeFocused();
});

test("Goals ubica cada objetivo únicamente por su fecha trimestral", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-08-15T12:00:00"));
  await onboard(page);
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Objetivo de Q3");
  await page.getByLabel("DD/MM/AAAA").fill("30/09/2026");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await expect(page.getByText("Objetivo de Q3")).toBeVisible();
  await page.getByRole("button", { name: /All areas|Todas las áreas/ }).click();
  await page.locator(".quarter-strip button").nth(1).click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await expect(page.getByText("Objetivo de Q3")).toHaveCount(0);
  await expect(page.getByText("0%").first()).toBeVisible();
  await page.getByRole("button", { name: /All areas|Todas las áreas/ }).click();
  await page.getByRole("button", { name: /Next year|Año siguiente/ }).click();
  await expect(page.locator(".area-card", { hasText: "Estudios" })).toBeVisible();
});

test("movimientos guía paso a paso y sugiere las descripciones más elegidas", async ({
  page,
}) => {
  await onboard(page);
  await addMovement(page, "income", "100", "Honorarios", "occasional");
  await page
    .getByRole("button", { name: /Add transaction|Registrar movimiento/ })
    .click();
  const field = (name: RegExp) =>
    page.locator(".segmented-field").filter({ hasText: name });
  // Al abrir no se enfoca la fecha: el teclado no aparece.
  await expect(page.locator(".modal")).toBeFocused();
  // La fecha va primero, arriba de Ingreso o Gasto.
  const dateBox = await page.locator(".modal form > label").first().boundingBox();
  const typeBox = await field(/Type|Tipo/).boundingBox();
  await expect(page.locator(".modal form > label").first()).toContainText(/Date|Fecha/);
  expect(dateBox!.y).toBeLessThan(typeBox!.y);
  // Al principio sólo Ingreso o Gasto.
  await expect(field(/Money|Dinero/)).toHaveCount(0);
  await expect(field(/Classification|Clasificación/)).toHaveCount(0);
  await expect(page.getByLabel(/Amount|Importe/)).toHaveCount(0);
  await field(/Type|Tipo/).getByRole("button", { name: /Income|Ingreso/ }).click();
  // Nada se completa con lo usado antes.
  await expect(field(/Money|Dinero/).locator("button[aria-pressed=true]")).toHaveCount(0);
  await expect(field(/Classification|Clasificación/)).toHaveCount(0);
  await expect(page.getByLabel(/Amount|Importe/)).toHaveCount(0);
  await field(/Money|Dinero/).getByRole("button", { name: /Digital money|Dinero digital/ }).click();
  await expect(
    field(/Classification|Clasificación/).locator("button[aria-pressed=true]"),
  ).toHaveCount(0);
  await expect(page.getByLabel(/Amount|Importe/)).toHaveCount(0);
  await field(/Classification|Clasificación/)
    .getByRole("button", { name: /Occasional|Eventual/ })
    .click();
  await expect(page.getByLabel(/Amount|Importe/)).toBeFocused();
  await page
    .getByRole("group", { name: /Usadas seguido|Frequently used/ })
    .getByRole("button", { name: "Honorarios" })
    .click();
  await expect(page.getByLabel(/Description|Descripción/)).toHaveValue("Honorarios");
  // Elegir una sugerencia no cambia lo que la persona ya eligió.
  await expect(
    field(/Money|Dinero/).getByRole("button", { name: /Digital money|Dinero digital/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.locator("#transaction-description-history option[value='Honorarios']"),
  ).toHaveCount(1);
  // Cambiar a Gasto vuelve a pedir dinero y clasificación.
  await field(/Type|Tipo/).getByRole("button", { name: /Expense|Gasto/ }).click();
  await expect(field(/Money|Dinero/).locator("button[aria-pressed=true]")).toHaveCount(0);
  await expect(field(/Classification|Clasificación/)).toHaveCount(0);
});

test("Finance desglosa cada clasificacion por descripcion con el color del donut", async ({ page }) => {
  await onboard(page);
  await page.getByRole("button", { name: /Finance|Finanzas/ }).last().click();
  await addMovement(page, "income", "100", "Honorarios", "occasional");
  await addMovement(page, "income", "250", "Venta usada", "occasional");
  await addMovement(page, "income", "50", "Honorarios", "occasional");

  const chart = page.locator(".finance-chart").filter({
    has: page.getByRole("heading", { name: /Income distribution|Distribucion de ingresos|Distribuci.n de ingresos/ }),
  });
  const segment = chart.locator(".donut-segment");
  const color = await segment.getAttribute("stroke");
  const donutBox = await chart.locator(".donut-chart").boundingBox();
  expect(donutBox).not.toBeNull();
  await chart.locator(".donut-chart").click({
    position: { x: donutBox!.width / 2, y: donutBox!.height * 0.14 },
  });

  await expect(chart.getByRole("heading", { name: /Breakdown by description|Desglose por descripcion/ })).toBeVisible();
  await expect(chart.getByRole("img", { name: /Venta usada/ })).toBeVisible();
  await expect(chart.getByRole("img", { name: /Honorarios/ })).toBeVisible();
  await expect(chart.locator(".description-bar")).toHaveCount(2);
  for (const bar of await chart.locator(".description-bar").all())
    await expect(bar).toHaveCSS("background-color", color === "#b07a58" ? "rgb(176, 122, 88)" : "rgb(108, 127, 163)");
  await chart.getByRole("button", { name: /Close breakdown|Cerrar desglose/ }).click();
  await expect(chart.locator(".description-chart")).toHaveCount(0);
});

test("USD holdings registra ahorro e inversión desde ambas barras", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Finance|Finanzas/ }).last().click();
  const holdings = page.locator(".usd-holdings");
  await expect(
    holdings.getByRole("button", {
      name: /Add investment|Añadir inversión/,
    }),
  ).toHaveCount(0);
  await holdings
    .getByLabel(/Cash USD savings|Ahorros USD en efectivo/)
    .fill("150");
  await holdings
    .getByRole("button", { name: /Register|Registrar/ })
    .first()
    .click();
  await holdings
    .getByLabel(/Digital USD savings|Ahorros USD digitales/)
    .fill("100");
  await holdings
    .getByRole("button", { name: /Register|Registrar/ })
    .nth(1)
    .click();
  await holdings.getByLabel(/USD investments|Dólares invertidos/).fill("400");
  await holdings
    .getByRole("button", { name: /Register|Registrar/ })
    .nth(2)
    .click();
  const metrics = holdings.locator(".holdings-metrics .metric");
  const [savingsEditor, investmentEditor] = await Promise.all([
    holdings.locator(".usd-savings-editor").boundingBox(),
    holdings.locator(".usd-investment-editor").boundingBox(),
  ]);
  if (page.viewportSize()!.width > 700) {
    expect(Math.abs(savingsEditor!.height - investmentEditor!.height)).toBeLessThan(2);
    const metricPositions = await metrics.evaluateAll((items) =>
      items.map((item) => ({
        labelTop: item.querySelector(":scope > span")!.getBoundingClientRect().top,
        valueTop: item.querySelector(":scope > strong")!.getBoundingClientRect().top,
      })),
    );
    expect(Math.max(...metricPositions.map((item) => item.labelTop)) - Math.min(...metricPositions.map((item) => item.labelTop))).toBeLessThan(2);
    expect(Math.max(...metricPositions.map((item) => item.valueTop)) - Math.min(...metricPositions.map((item) => item.valueTop))).toBeLessThan(2);
  }
  await expect(metrics.nth(0)).toContainText(/USD 250/);
  await expect(metrics.nth(0)).toContainText(/USD 150/);
  await expect(metrics.nth(0)).toContainText(/USD 100/);
  await expect(metrics.nth(1)).toContainText(/USD 400/);
  await expect(metrics.nth(2)).toContainText(/USD 650/);

  await holdings
    .getByLabel(/Cash USD savings|Ahorros USD en efectivo/)
    .fill("-50");
  await holdings
    .getByRole("button", { name: /Register|Registrar/ })
    .first()
    .click();
  await holdings.getByLabel(/USD investments|Dólares invertidos/).fill("-100");
  await holdings
    .getByRole("button", { name: /Register|Registrar/ })
    .nth(2)
    .click();
  await expect(metrics.nth(0)).toContainText(/USD 200/);
  await expect(metrics.nth(1)).toContainText(/USD 300/);
  await expect(metrics.nth(2)).toContainText(/USD 500/);
  await expect(holdings.locator(".investment-list .stat-row")).toHaveCount(0);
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
  await addAreaWithGoal(page, "Emotional control", "Meta emocional");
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
  await addAreaWithGoal(
    page,
    "Familia y relaciones personales cercanas",
    "Meta familia",
  );
  await openMore(page, isMobile);
  await page
    .getByRole("button", { name: /Progress|Progreso/ })
    .last()
    .click();
  await expect(page.locator(".radar:not(.radar-compact)")).toBeVisible();
  await expect(page.locator(".radar text")).toHaveCount(3);
  await expect(
    page
      .locator(
        '.radar:not(.radar-compact) text[aria-label="Familia y relaciones personales cercanas"]',
      )
      .locator("tspan"),
  ).toHaveCount(2);
  await expect(
    page
      .locator(
        '.radar:not(.radar-compact) text[aria-label="Emotional control"]',
      )
      .locator("tspan"),
  ).toHaveCount(2);
  const radarBox = await page
    .locator(".radar:not(.radar-compact)")
    .boundingBox();
  const labelBoxes = await page
    .locator(".radar:not(.radar-compact) text")
    .evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect()));
  expect(radarBox).not.toBeNull();
  for (const box of labelBoxes) {
    expect(box.left).toBeGreaterThanOrEqual(radarBox!.x - 1);
    expect(box.right).toBeLessThanOrEqual(radarBox!.x + radarBox!.width + 1);
  }
});

test("la rueda hereda el trimestre anterior y descuenta objetivos vencidos", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-10-15T12:00:00") });
  await onboard(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("productivity-signed-out");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction(
            ["areas", "projects"],
            "readwrite",
          );
          const areas = transaction.objectStore("areas");
          const projects = transaction.objectStore("projects");
          const getAreas = areas.getAll();
          getAreas.onerror = () => reject(getAreas.error);
          getAreas.onsuccess = () => {
            const areaId = getAreas.result[0].id;
            const common = {
              areaId,
              measurableResult: "Resultado",
              completionCriteria: "Criterio",
              archived: false,
              createdAt: "2026-07-01T12:00:00",
            };
            projects.put({
              ...common,
              id: "previous-completed",
              name: "Cierre anterior",
              endDate: "2026-09-30",
              completed: true,
              completedAt: "2026-09-30T12:00:00",
              progressOverride: 100,
            });
            for (const [index, endDate] of [
              "2026-10-05",
              "2026-11-10",
              "2026-12-10",
              "2026-12-20",
            ].entries())
              projects.put({
                ...common,
                id: `current-${index}`,
                name: `Objetivo actual ${index + 1}`,
                endDate,
                completed: false,
                progressOverride: 0,
                quarterIds: ["2026-Q4"],
              });
          };
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
  );
  await page.reload();

  await page
    .getByRole("button", { name: /Progress|Progreso/ })
    .last()
    .click();
  const areaCard = page
    .locator(".progress-area-card")
    .filter({ hasText: /Estudios|Studies/ });
  await expect(areaCard).toContainText("75%");
  await expect(page.locator(".radial-actual")).toHaveAttribute(
    "stroke-dasharray",
    "75 25",
  );
});

test("idioma cambia inmediatamente y persiste", async ({ page, isMobile }) => {
  await onboard(page);
  await expect(page.locator(".sidebar .brand-small")).toHaveAttribute(
    "src",
    "/assets/productivity-symbol-ui-v2.png",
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
  const hexColor = page.locator("#accent-hex-input");
  await hexColor.fill("#5b9cf6");
  await hexColor.press("Enter");
  await expect(page.locator("html")).toHaveCSS("--accent", "#5b9cf6");
  await hexColor.fill("invalido");
  await hexColor.press("Enter");
  await expect(page.getByRole("alert")).toBeVisible();
  await hexColor.fill("c7a75a");
  await hexColor.press("Enter");
  await expect(page.locator("html")).toHaveCSS("--accent", "#c7a75a");
  const backgroundHex = page.locator("#background-hex-input");
  await backgroundHex.fill("#20241f");
  await backgroundHex.press("Enter");
  await expect(page.locator("html")).toHaveCSS("--bg", "#20241f");
  await expect(page.locator("html")).not.toHaveCSS("--surface", "#191a16");
  await expect(page.locator("html")).not.toHaveCSS("--surface-2", "#24251f");
  const themedSurfaces = await page.locator(".sidebar, .panel").evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).backgroundColor),
  );
  expect(themedSurfaces.every((color) => color !== "rgb(25, 26, 22)")).toBe(true);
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
    page.getByText(/Calendar|Calendario|Google/),
  ).toHaveCount(0);
});

test("móvil centra períodos y evita superponer controles fijos", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Comportamiento exclusivo del layout móvil");
  // A mid-year date keeps the selected quarter and month away from the strip edges.
  await page.clock.setFixedTime(new Date("2026-08-15T12:00:00"));
  await onboard(page);

  const settingsBox = await page.locator(".mobile-settings-button").boundingBox();
  const headerBox = await page.locator(".page-header").boundingBox();
  expect(settingsBox).not.toBeNull();
  expect(headerBox).not.toBeNull();
  expect(settingsBox!.y + settingsBox!.height).toBeLessThanOrEqual(headerBox!.y);

  const overall = page.locator(".overall-summary");
  const wheelBox = await overall.locator(".life-visualization").boundingBox();
  const progressLinkBox = await overall
    .getByRole("button", {
      name: /View full progress|Ver progreso completo/,
    })
    .boundingBox();
  expect(wheelBox).not.toBeNull();
  expect(progressLinkBox).not.toBeNull();
  expect(wheelBox!.y + wheelBox!.height).toBeLessThanOrEqual(progressLinkBox!.y);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const overallBottom = await overall.boundingBox();
  const bottomNav = await page.locator(".bottom-nav").boundingBox();
  expect(overallBottom).not.toBeNull();
  expect(bottomNav).not.toBeNull();
  expect(overallBottom!.y + overallBottom!.height).toBeLessThanOrEqual(bottomNav!.y);

  const expectCentered = async (stripSelector: string) => {
    // Espera a que termine el deslizamiento entre secciones: durante la
    // transición todavía está la tira de la sección anterior.
    await expect(page.locator("html")).not.toHaveClass(/navigating/);
    const strip = page.locator(stripSelector);
    const selected = strip.locator('[aria-current="date"]');
    await expect(selected).toBeVisible();
    const [stripBox, selectedBox] = await Promise.all([
      strip.boundingBox(),
      selected.boundingBox(),
    ]);
    expect(stripBox).not.toBeNull();
    expect(selectedBox).not.toBeNull();
    expect(
      Math.abs(
        selectedBox!.x +
          selectedBox!.width / 2 -
          (stripBox!.x + stripBox!.width / 2),
      ),
    ).toBeLessThan(12);
  };

  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  await expectCentered(".quarter-strip");
  await page.getByRole("button", { name: /Finance|Finanzas/ }).last().click();
  await expectCentered(".month-strip");
  await page.getByRole("button", { name: /Progress|Progreso/ }).last().click();
  await expectCentered(".month-strip");
  await page.getByRole("button", { name: /Habits|Hábitos/ }).last().click();
  const history = page.locator(".habit-history-scroll");
  const todayLabel = history.locator(".habit-history-date:not(.future)").last();
  await expect
    .poll(async () => {
      const [historyBox, todayBox] = await Promise.all([
        history.boundingBox(),
        todayLabel.boundingBox(),
      ]);
      if (!historyBox || !todayBox) return Number.POSITIVE_INFINITY;
      return Math.abs(
        todayBox.x + todayBox.width / 2 - (historyBox.x + historyBox.width / 2),
      );
    })
    .toBeLessThan(30);
});

test("los diálogos se cierran con Escape, conservan el foco y archivar se puede deshacer", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Goals|Objetivos/ }).last().click();
  const addArea = page.getByRole("button", { name: /Add area|Añadir área/ });
  await addArea.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-labelledby", /.+/);
  await expect
    .poll(() => dialog.evaluate((node) => node.contains(document.activeElement)))
    .toBe(true);
  for (let index = 0; index < 12; index++) await page.keyboard.press("Tab");
  await expect
    .poll(() => dialog.evaluate((node) => node.contains(document.activeElement)))
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(addArea).toBeFocused();

  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Edit area|Editar área/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Archive|Archivar/ }).click();
  // Archivar no pide confirmación: ofrece deshacer.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("status").getByRole("button", { name: /Deshacer|Undo/ }).click();
  await page.getByRole("button", { name: /All areas|Todas las áreas/ }).click();
  await expect(page.locator(".area-card", { hasText: "Estudios" })).toBeVisible();
});

test("presupuestos, análisis con PDF y respaldo con propuesta antes de importar", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Finance|Finanzas/ }).last().click();
  await addMovement(page, "expense", "900", "Supermercado", "variable");
  await addMovement(page, "expense", "200", "Café", "smallExpense");

  const budgets = page.locator(".budgets-panel");
  await budgets.getByRole("button", { name: /New budget|Nuevo presupuesto/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Supermercado" }).click();
  await dialog.getByLabel(/Monthly limit|Límite mensual/).fill("1000");
  await dialog.getByRole("button", { name: /Save|Guardar/ }).click();
  await expect(budgets.locator(".budget-row.warning")).toContainText("Supermercado");
  await expect(budgets).toContainText(/90%/);

  const reports = page.locator(".finance-reports");
  await reports.getByRole("button", { name: /Last 6 months|Últimos 6 meses/ }).click();
  await expect(reports.locator(".report-bar")).toHaveCount(6);
  await expect(reports.locator(".report-categories")).toContainText("Supermercado");
  await reports.getByRole("button", { name: /Export PDF|Exportar PDF/ }).click();
  const preview = page.getByRole("dialog");
  await expect(preview.getByRole("heading", { name: /PDF preview|Vista previa del PDF/ })).toBeVisible();
  await expect(preview.locator(".pdf-preview-pages img").first()).toBeVisible();
  const light = preview.getByRole("button", { name: /^(Light|Claro)$/ });
  await light.click();
  await expect(light).toHaveAttribute("aria-pressed", "true");
  await expect(preview.locator(".pdf-preview-pages img").first()).toBeVisible();
  const pdf = page.waitForEvent("download");
  await preview.getByRole("button", { name: /Download PDF|Descargar PDF/ }).click();
  expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/);
  await expect(preview).toHaveCount(0);

  await page.getByRole("button", { name: /Settings|Configuración/ }).first().click();
  const backup = page.waitForEvent("download");
  await page.getByRole("button", { name: /^(Export|Exportar)/ }).click();
  const backupPath = await (await backup).path();
  await page.locator("input[type=file]").setInputFiles(backupPath);
  const proposal = page.getByRole("dialog");
  await expect(proposal).toContainText(/Review before importing|Revisá antes de importar/);
  await expect(proposal.getByRole("row", { name: /Transactions|Movimientos/ })).toContainText("2");
  await proposal.getByRole("button", { name: /^(Import|Importar)$/ }).click();
  await expect(page.locator(".toast-region")).toContainText(/Backup imported|Respaldo importado/);
});

test("una meta con tareas avanza desde el panel Tareas", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  const nav = page.locator(".sidebar nav:visible, .bottom-nav:visible");
  await nav.getByRole("button", { name: /Goals|Objetivos/ }).click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^(Nombre|Name)$/).fill("Aprobar inglés");
  for (const [index, name] of ["Elegir curso", "Rendir examen"].entries()) {
    await dialog.getByRole("button", { name: /Add task|Agregar tarea/ }).click();
    await dialog.locator(".goal-task-row > input").nth(index).fill(name);
  }
  const save = dialog.getByRole("button", { name: /Guardar|Save/ });
  // Una tarea no puede pasar la fecha límite del objetivo.
  const taskDate = dialog.locator(".goal-task-row").last().getByLabel("DD/MM/AAAA");
  const today = await taskDate.inputValue();
  await taskDate.fill("31/12/2099");
  await expect(save).toBeDisabled();
  await taskDate.fill(today);
  await expect(dialog.locator('input[type="file"]')).toHaveCount(0);
  await save.click();
  await expect(page.locator(".roadmap-progress")).toContainText("0%");

  await nav.getByRole("button", { name: /^(Today|Hoy)$/ }).click();
  await expect(page.locator(".next-up-count.tasks")).toContainText("2");
  const tasksTab = nav.getByRole("button", { name: /Tasks|Tareas/ });
  await expect(tasksTab).toHaveAccessibleName(/2/);
  await tasksTab.click();
  const card = page.locator(".task-card", { hasText: "Elegir curso" });
  await expect(card).toContainText(/Estudios|Studies/);
  await expect(card).toContainText("Aprobar inglés");
  await card.locator(".task-check").click();
  await expect(tasksTab).toHaveAccessibleName(/1/);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.locator(".task-card", { hasText: "Rendir examen" }).getByRole("button", { name: /Change day|Cambiar día/ }).click();
  await page.getByRole("dialog").getByLabel("DD/MM/AAAA").fill("31/12/2099");
  await expect(page.getByRole("dialog").getByRole("button", { name: /Guardar|Save/ })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.locator(".task-card", { hasText: "Rendir examen" }).locator(".task-check").click();
  // La última tarea sólo propone completar el objetivo.
  await page.getByRole("alertdialog").getByRole("button", { name: /Complete goal|Completar objetivo/ }).click();
  await expect(tasksTab).toHaveAccessibleName(/^(Tasks|Tareas)$/);

  await nav.getByRole("button", { name: /Goals|Objetivos/ }).click();
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await expect(page.locator(".roadmap-item")).toHaveClass(/done/);
  await expect(page.locator(".roadmap-progress")).toContainText("100%");
  // Destildar un paso reabre el objetivo.
  await page.locator(".goal-steps .task-check").first().click();
  await expect(page.locator(".roadmap-item")).not.toHaveClass(/done/);
  await expect(page.locator(".roadmap-progress")).toContainText("50%");
  // Eliminar el objetivo se puede deshacer con sus tareas.
  await page.locator(".goal-actions").getByRole("button", { name: /Edit|Editar/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^(Delete|Eliminar)$/ }).click();
  await expect(page.locator(".roadmap-item")).toHaveCount(0);
  await page
    .locator(".toast", { hasText: /Goal deleted|Objetivo eliminado/ })
    .getByRole("button", { name: /Undo|Deshacer/ })
    .click();
  await expect(page.locator(".goal-steps li")).toHaveCount(2);

  if (isMobile) {
    await page.setViewportSize({ width: 360, height: 740 });
    const clipped = await page
      .locator(".bottom-nav button > span")
      .evaluateAll((items) => items.filter((item) => item.scrollWidth > item.clientWidth + 1).length);
    expect(clipped).toBe(0);
  }
});

test("Hábitos muestra la racha propia y la grilla del mes", async ({ page }) => {
  await onboard(page);
  const nav = page.locator(".sidebar nav:visible, .bottom-nav:visible");
  await nav.getByRole("button", { name: /Habits|Hábitos/ }).click();
  for (const name of ["Leer", "Entrenar"]) {
    await page.getByRole("button", { name: /Add habit|Añadir hábito/ }).click();
    await page.getByLabel(/Nombre|Name/).fill(name);
    await page.getByRole("button", { name: /Guardar|Save/ }).click();
  }
  await page.locator(".habit-quick", { hasText: "Leer" }).click();
  await expect(page.locator(".habit-streak")).toHaveCount(1);
  await expect(
    page.locator(".habit-quick", { hasText: "Leer" }).locator(".habit-streak"),
  ).toHaveAccessibleName(/1/);
  const row = page.locator(".habit-grid-panel tbody tr", { hasText: "Leer" });
  await expect(row.locator(".grid-day.done")).toHaveCount(1);
  await expect(row).toContainText("100%");
  await expect(
    page.locator(".habit-grid-panel tbody tr", { hasText: "Entrenar" }).locator(".grid-day.pending"),
  ).toHaveCount(1);
  await page.getByRole("button", { name: /Previous grid month|Mes anterior de la grilla/ }).click();
  await row.locator("td").first().click();
  await expect(page.locator(".habit-date-selector").getByLabel("DD/MM/AAAA")).toHaveValue(/^01\//);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("un área muestra su foto en la lista y al entrar, y se puede quitar", async ({
  page,
}) => {
  await onboard(page);
  await page
    .locator(".sidebar nav:visible, .bottom-nav:visible")
    .getByRole("button", { name: /Goals|Objetivos/ })
    .click();
  const card = page.locator(".area-card", { hasText: "Estudios" });
  await card.click();
  const dialog = page.getByRole("dialog");
  const edit = page.getByRole("button", { name: /Edit area|Editar área/ });
  await edit.click();
  await dialog.locator('input[type="file"]').setInputFiles("public/assets/productivity-symbol-ui-v2.png");
  // Se ubica arrastrando y se acerca con la barra; ambos quedan guardados.
  const space = dialog.getByRole("group", { name: /Place the photo|Ubicar la foto/ });
  await space.scrollIntoViewIfNeeded();
  await dialog.getByRole("slider", { name: /zoom/i }).fill("2");
  const box = (await space.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 30, { steps: 4 });
  await page.mouse.up();
  const framed = (await space.locator("img").getAttribute("style"))!;
  expect(framed).toContain("scale(2)");
  expect(framed).not.toContain("50%");
  await dialog.getByRole("button", { name: /Guardar|Save/ }).click();
  await expect(page.locator(".area-cover-hero img")).toBeVisible();
  await page.reload();
  await page
    .locator(".sidebar nav:visible, .bottom-nav:visible")
    .getByRole("button", { name: /Goals|Objetivos/ })
    .click();
  await expect(card.locator(".area-cover")).toContainText("Estudios");
  await expect(card.locator(".area-cover img")).toHaveAttribute("style", framed);
  await card.click();
  await edit.click();
  await dialog.getByRole("button", { name: /Remove photo|Quitar foto/ }).click();
  await dialog.getByRole("button", { name: /Guardar|Save/ }).click();
  await expect(page.locator(".area-cover-hero")).toHaveCount(0);
});
