if (new URLSearchParams(location.search).get("category") === "basse") location.replace("bass.html");
const params = new URLSearchParams(window.location.search);
const category = params.get("category");

try {
  const categoriesResponse = await fetch("data/categories.json");
  if (!categoriesResponse.ok) {
    throw new Error(`HTTP ${categoriesResponse.status}`);
  }

  const categories = await categoriesResponse.json();
  const current = categories.find(item => item.id === category && item.exerciseFile);

  if (!current) {
    window.location.replace("index.html");
  } else {
    document.title = `Exercices — ${current.title}`;
    document.getElementById("category-title").textContent = current.title;
    document.getElementById("category-description").textContent = current.description;
    const response = await fetch(current.exerciseFile);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const exercises = await response.json();

    const list = document.getElementById("exercise-list");
    if (!exercises.length) {
      list.innerHTML = '<article class="instruction-card"><h2>En construction</h2><p>Les premiers exercices de basse apparaîtront ici.</p></article>';
      document.getElementById("category-description").hidden = true;
    }

    let previousGroup;
    for (const exercise of exercises) {
      if (exercise.group !== previousGroup) {
        const heading = document.createElement("h2");
        heading.className = "group-heading";
        heading.textContent = exercise.group;
        list.append(heading);
        previousGroup = exercise.group;
      }

      const card = document.createElement("a");
      card.className = "menu-card";
      card.href = exercise.href;
      card.innerHTML = '<div><h3></h3><p></p></div><span aria-hidden="true">→</span>';
      card.querySelector("h3").textContent = exercise.title;
      card.querySelector("p").textContent = exercise.description;
      list.append(card);
    }
  }
} catch (error) {
  console.error("Impossible de charger la catégorie :", error);
  document.getElementById("exercise-list").textContent = "Impossible de charger les exercices pour le moment.";
}
