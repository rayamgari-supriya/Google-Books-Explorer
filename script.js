let debounceTimer;

function debouncedSearch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(searchBooks, 500);
}

function searchBooks() {
  const query = document.getElementById("query").value.trim();
  const sort = document.getElementById("sort").value;
  const filter = document.getElementById("filter").value;
  const lang = document.getElementById("lang").value;

  if (!query) {
    document.getElementById("books").innerHTML = "<p>Type something to search!</p>";
    return;
  }

  let url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}`;

  if (sort === "newest") url += `&orderBy=${sort}`;
  if (filter && filter !== "all") url += `&filter=${filter}`;
  if (lang && lang !== "any") url += `&langRestrict=${lang}`;

  document.getElementById("books").innerHTML = "<p>Loading...</p>";

  fetch(url)
    .then(res => {
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      return res.json();
    })
    .then(data => {
      if (!data.items || data.items.length === 0) {
        document.getElementById("books").innerHTML = "<p>No results found.</p>";
        return;
      }

      const booksHTML = data.items.map(item => {
        const info = item.volumeInfo;
        return `
          <div class="card">
            <img src="${info.imageLinks?.thumbnail || 'https://via.placeholder.com/128x192?text=No+Image'}" alt="No image" />
            <h3>${info.title}</h3>
            <p>${info.authors?.join(", ") || "Unknown Author"}</p>
            <a href="${info.previewLink}" target="_blank">🔗 Preview</a>
            <button onclick='toggleFavorite("${item.id}", ${JSON.stringify(info).replace(/'/g, "")})'>
              ${isFavorite(item.id) ? "💔 Remove Favorite" : "❤ Add Favorite"}
            </button>
          </div>`;
      }).join("");

      document.getElementById("books").innerHTML = booksHTML;
    })
    .catch(error => {
      console.error("Error fetching books:", error);
      document.getElementById("books").innerHTML = `<p>Error fetching data: ${error.message}</p>`;
    });
}

function toggleFavorite(id, info) {
  let favs = JSON.parse(localStorage.getItem("favorites") || "{}");
  if (favs[id]) {
    delete favs[id];
  } else {
    favs[id] = info;
  }
  localStorage.setItem("favorites", JSON.stringify(favs));
  searchBooks(); // Refresh the list
}

function isFavorite(id) {
  let favs = JSON.parse(localStorage.getItem("favorites") || "{}");
  return !!favs[id];
}

function showFavorites() {
  const favs = JSON.parse(localStorage.getItem("favorites") || "{}");
  const listDiv = document.getElementById("favList");

  function renderFavorites(filter = "") {
    listDiv.innerHTML = "";
    const entries = Object.entries(favs);
    if (entries.length === 0) {
      listDiv.innerHTML = "<p>No favorites saved.</p>";
      return;
    }

    entries.forEach(([id, info]) => {
      if (info.title.toLowerCase().includes(filter)) {
        listDiv.innerHTML += `
          <div class="card">
            <img src="${info.imageLinks?.thumbnail || ''}" />
            <h3>${info.title}</h3>
            <p>${info.authors?.join(", ") || "Unknown Author"}</p>
            <a href="${info.previewLink}" target="_blank">🔗 Preview</a>
            <button onclick='removeFavorite("${id}")'>🗑 Remove</button>
          </div>`;
      }
    });
  }

  renderFavorites();

  const favSearchInput = document.getElementById("favSearch");
  favSearchInput.value = "";
  favSearchInput.oninput = function () {
    renderFavorites(this.value.toLowerCase());
  };

  document.getElementById("favModal").classList.add("show");
}

function closeFavorites() {
  document.getElementById("favModal").classList.remove("show");
}

function removeFavorite(id) {
  const favs = JSON.parse(localStorage.getItem("favorites") || "{}");
  delete favs[id];
  localStorage.setItem("favorites", JSON.stringify(favs));
  showFavorites(); // Refresh modal
}

function toggleDark() {
  document.body.classList.toggle("dark");
}

function voiceSearch() {
  if (!('webkitSpeechRecognition' in window)) {
    alert("Voice search not supported in this browser.");
    return;
  }

  const recognition = new webkitSpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;

  recognition.onresult = function (event) {
    const transcript = event.results[0][0].transcript;
    document.getElementById("query").value = transcript;
    searchBooks();
  };

  recognition.onerror = function (event) {
    alert("Voice recognition error: " + event.error);
  };

  recognition.start();
}

// Trigger search with Enter key
document.getElementById("query").addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    debouncedSearch();
  }
});
