import { FetchFactory } from "./FetchFactory";
import { ElementFactory } from "./ElementFactory";

/**
 * Utilities class provides static helper methods for navigation,
 * loading content, managing NSFW state, and UI updates in Gposes Xplorer.
 */
export class Utilities {
  /**
   * Global flag indicating if NSFW mode is enabled.
   * Set via setIsNsfw() based on URL and welcome page status.
   * @type {boolean}
   */
  static isNsfw = false;

  /**
   * Sets NSFW (Not Safe For Work) flag based on URL parameters.
   * Checks both welcome page status and "isNsfw" query parameter.
   * Modifies global `isNsfw` variable.
   * Requires `isWelcomePage()` to be true for NSFW flag activation.
   */
  static setIsNsfw() {
    const searchParams = new URLSearchParams(window.location.search);
    // Only enable NSFW if on the welcome page and query param isNsfw=true
    this.isNsfw = this.isWelcomePage() && searchParams.get("isNsfw") === "true";
  }

  static get WELCOME_TITLE() {
    return "Welcome | Gposes Xplorer";
  }

  static isWelcomePage() {
    return document.title === this.WELCOME_TITLE;
  }

  static joinFolderPath(base = "", child = "") {
    return [base, child]
      .filter((part) => typeof part === "string" && part.length > 0)
      .map((part) => part.replace(/^\/+|\/+$/g, ""))
      .filter((part) => part.length > 0)
      .join("/");
  }

  static resolveAssetUrl(host = "", path = "") {
    return ElementFactory.resolveAssetUrl(host, path);
  }

  static setHeaderSearch(visible) {
    const searchBar = document.querySelector(".header-search");
    if (!searchBar) return;

    searchBar.hidden = !visible;
    const bumper = document.querySelector(".bumper");
    if (bumper) {
      bumper.style.height = visible ? "6.2rem" : "4.2rem";
    }

    if (visible) {
      const cards = Array.from(document.querySelectorAll(".repository .card"));
      const searchCount = searchBar.querySelector(".search-count");
      searchCount.textContent = `${cards.length} found`;
    }
  }

  static resetHeaderSearch() {
    const searchBar = document.querySelector(".header-search");
    if (!searchBar) return;

    const searchInput = searchBar.querySelector(".folder-search");
    searchInput.value = "";
    searchInput.dispatchEvent(new Event("input"));
  }

  static setDocumentTitle(title = "") {
    document.title = title;
  }

  static getLinkTitle(link = "") {
    let title = "";
    if (link !== null) {
      if (
        link.split("/").pop() === "1.SFW" ||
        link.split("/").pop() === "2.NSFW"
      ) {
        title = link.split("/")[0];
      } else {
        title = link.split("/").pop();
      }
    }
    return title;
  }

  /**
   * No search params => ['Welcome', null]
   * ?folder=Gifts%2F1.SFW => ['Gifts', 'Gifts/1.SFW']
   * ?folder=Gifts%2F1.SFW%2FMiphie => ['Miphie', 'Gifts/1.SFW/Miphie']
   */
  static getFolder() {
    const searchParams = new URLSearchParams(window.location.search);
    const link = searchParams.get("folder");

    return [this.getLinkTitle(link), link];
  }

  static loadContent(host = "") {
    this.setIsNsfw();
    const content = this.getFolder();
    if (content[1] !== null) {
      this.setHeaderSearch(true);
      document.querySelector("header ul:nth-child(3)").style.visibility =
        "hidden";
      document.querySelector("header ul:nth-child(2)").style.visibility =
        "visible";
      if (
        content[1].split("/").pop() === content[0] &&
        content[1].split("/").length > 1
      ) {
        document.querySelector(
          "header ul:nth-child(2) li:nth-child(2)"
        ).style.display = "block";
      } else {
        document.querySelector(
          "header ul:nth-child(2) li:nth-child(2)"
        ).style.display = "none";
      }
      this.setDocumentTitle(`${content[0]} | Gposes Xplorer`);
      this.loadFolder(host, content[1]);
    } else {
      this.setHeaderSearch(false);
      const searchParams = new URLSearchParams(window.location.search);
      document.querySelector(
        `header ul input[name='isNSFW'][value='${this.isNsfw}']`
      ).checked = true;
      document.querySelector("header ul:nth-child(3)").style.visibility =
        searchParams.get("isNsfw") === null ? "hidden" : "visible";
      document.querySelector("header ul:nth-child(2)").style.visibility =
        "hidden";
      this.setDocumentTitle(this.WELCOME_TITLE);
      this.loadSources(host);
    }
  }

  static async loadSources(host = "") {
    const repository = document.querySelector(".repository");
    repository.innerHTML = "<span></span>";

    const spinner = ElementFactory.createSpinner();
    document.body.appendChild(spinner);

    repository.innerHTML += "<h3>Last addition</h3>";
    await FetchFactory.fetchLast(host, this.isNsfw, true)
      .then((additions) => {
        const carousel = ElementFactory.createRecentCarousel(host, additions);
        repository.appendChild(carousel);

        Array.from(carousel.querySelectorAll(".card")).forEach((card, idx) => {
          card.addEventListener("click", () => {
            this.goToFolder(card.dataset.link);
          });
        });

        repository.appendChild(ElementFactory.createSeparation());
      })
      .catch((err) => console.error(err.message));

    const h3 = document.createElement("h3");
    h3.innerHTML = "Sources";
    repository.appendChild(h3);

    const collator = new Intl.Collator("en", {
      numeric: true,
      sensitivity: "base",
    });
    await FetchFactory.fetchSources(host, this.isNsfw)
      .then((sources) => {
        const sortedSources = sources.sort((a, b) =>
          collator.compare(a[0], b[0])
        );
        sources.forEach((source) => {
          let preview = source[1];
          if (source[1] !== "../assets/img/folder.png") {
            preview = source[1].replace("../", host);
          }

          const sourceFolder = ElementFactory.createSourceFolder(
            this.getLinkTitle(source[0]),
            source[0],
            preview
          );
          sourceFolder.addEventListener("click", () => {
            this.goToFolder(source[0]);
          });

          repository.appendChild(sourceFolder);
        });

        const maxItems = Math.max(...this.itemsPerFlexRow(repository));
        Array.from(document.querySelectorAll(".carousel .card")).forEach(
          (card) => {
            card.style = `--max-items: ${maxItems}`;
          }
        );
        ElementFactory.updateCarouselButton();
      })
      .catch((err) => console.error("Failed to fetch sources :", err.message));

    spinner.remove();
  }

  static async loadFolder(host = "", link = "") {
    const repository = document.querySelector(".repository");
    repository.innerHTML = "";
    this.resetHeaderSearch();
    this.setHeaderSearch(true);

    const spinner = ElementFactory.createSpinner();
    document.body.appendChild(spinner);

    const collator = new Intl.Collator("en", {
      numeric: true,
      sensitivity: "base",
    });
    const [folderResult, thumbnailResult] = await Promise.allSettled([
      FetchFactory.fetchFolders(host, link),
      FetchFactory.fetchThumbnails(host, link),
    ]);

    const folders =
      folderResult.status === "fulfilled" ? folderResult.value : [];
    const thumbnails =
      thumbnailResult.status === "fulfilled" ? thumbnailResult.value : [];

    if (folderResult.status === "rejected") {
      console.error("Failed to fetch folders :", folderResult.reason.message);
    }
    if (thumbnailResult.status === "rejected") {
      console.error(
        "Failed to fetch thumbnails :",
        thumbnailResult.reason.message
      );
    }

    const sortedFolders = folders.sort((a, b) =>
      collator.compare(a[0], b[0])
    );
    sortedFolders.forEach((folder) => {
      const preview =
        folder[1] === "../assets/img/folder.png"
          ? "./assets/img/folder.png"
          : this.resolveAssetUrl(host, folder[1]);
      const folderLink = this.joinFolderPath(link, folder[0]);

      const folderContent = ElementFactory.createSourceFolder(
        this.getLinkTitle(folder[0]),
        folderLink,
        preview
      );

      folderContent.addEventListener("click", () => {
        this.goToFolder(folderLink);
      });

      repository.appendChild(folderContent);
    });

    if (folders.length > 0 && thumbnails.length > 0) {
      repository.appendChild(ElementFactory.createSeparation());
    }

    const sortedThumbnails = thumbnails.sort((a, b) =>
      collator.compare(a[1][0], b[1][0])
    );
    sortedThumbnails.forEach((thumbnail) => {
      repository.appendChild(
        ElementFactory.createPicture(host, thumbnail[1][0], thumbnail[1][1])
      );
    });

    if (folders.length === 0 && thumbnails.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-folder";
      empty.textContent = "No subfolders or screenshots found.";
      repository.appendChild(empty);
    }
    this.resetHeaderSearch();
    this.setHeaderSearch(true);
    spinner.remove();

    const downloadButton = ElementFactory.createDownloadButton(host, link);
    repository.appendChild(downloadButton);
    downloadButton.addEventListener("click", function () {
      const spinner = ElementFactory.createSpinner();
      document.body.appendChild(spinner);
      FetchFactory.fetchZipStatus(host, link)
        .then((success) => {
          if (!success) {
            console.error("Error when creating ZIP file.");
          } else {
            const anchor = document.createElement("a");
            anchor.style.display = "none";
            anchor.href = `${host}api/download.php?folder=${link}`;
            anchor.click();
            anchor.remove();
          }
        })
        .catch((err) => console.error(err.message))
        .finally(() => {
          spinner.remove();
        });
    });
  }

  static initMainParts(host = "") {
    FetchFactory.fetchNewSource(host)
      .then((news) => {
        if (news.length > 0) {
          console.warn("New sources added: ", news.concat(", "));
        }
      })
      .catch((err) => console.error("Failed to fetch new sources :", err.message));

    const header = ElementFactory.createHeader();
    document.body.appendChild(header);
    const searchBar = ElementFactory.createSearchBar();
    header.appendChild(searchBar);
    const searchInput = searchBar.querySelector(".folder-search");
    const searchCount = searchBar.querySelector(".search-count");
    searchInput.addEventListener("input", (event) => {
      const query = event.currentTarget.value.trim().toLocaleLowerCase();
      const cards = Array.from(
        document.querySelectorAll(".repository .card")
      );
      let found = 0;
      cards.forEach((card) => {
        const title = (card.dataset.title || "").toLocaleLowerCase();
        const matches = query.length === 0 || title.includes(query);
        card.hidden = !matches;
        if (matches) found++;
      });
      searchCount.textContent = `${found} found`;
    });
    header.querySelector("ul:nth-child(2) li").addEventListener("click", () => {
      this.returnIndex();
    });
    header
      .querySelector("ul:nth-child(2) li:nth-child(2)")
      .addEventListener("click", () => {
        this.goBack();
      });

    Array.from(
      document.querySelectorAll("header ul:nth-child(3) li label")
    ).forEach((label) => {
      label.addEventListener("click", (event) => {
        this.changeNsfwPart(event.currentTarget.previousElementSibling.value);
      });
    });

    const bumper = document.createElement("div");
    bumper.classList = "bumper";
    document.body.appendChild(bumper);

    document.body.appendChild(ElementFactory.createRepository());
  }

  static goToFolder(link) {
    const state = { data: "optional state object" };
    const title = this.getLinkTitle(link);
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.set("folder", link);

    const newUrl =
      `${document.location.pathname}` +
      (searchParams.toString() === "" ? "" : "?") +
      `${searchParams.toString()}`;
    const documentTitle = title
      ? `${title} | Gposes Xplorer`
      : this.WELCOME_TITLE;
    history.pushState(state, documentTitle, newUrl);
    this.setDocumentTitle(documentTitle);
  }

  static goBack() {
    const searchParams = new URLSearchParams(window.location.search);
    const folder = searchParams.get("folder");
    if (!folder) {
      this.returnIndex();
      return;
    }

    const parentFolder = folder.split("/").slice(0, -1).join("/");
    if (parentFolder) {
      this.goToFolder(parentFolder);
    } else {
      this.returnIndex();
    }

    try {
      setTimeout(() => {
        const folderCard = document.querySelector(
          `[data-link="${CSS.escape(folder)}"]`
        );
        folderCard?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        document
          .querySelector(".bumper")
          ?.scrollIntoView({ behavior: "instant", block: "start" });
      }, 500);
    } catch (error) {
      console.error("Scroll unavailable!");
    }
  }

  static returnIndex() {
    const state = { data: "optional state object" };
    const title = this.WELCOME_TITLE;
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.delete("folder");

    const newUrl =
      `${document.location.pathname}` +
      (searchParams.toString() === "" ? "" : "?") +
      `${searchParams.toString()}`;
    history.pushState(state, title, newUrl);
    this.setDocumentTitle(title);
  }

  static changeNsfwPart(value) {
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.set("isNsfw", value);
    const state = { data: "optional state object" };
    const title = this.WELCOME_TITLE;

    const newUrl =
      `${document.location.pathname}` +
      (searchParams.toString() === "" ? "" : "?") +
      `${searchParams.toString()}`;
    history.pushState(state, title, newUrl);
    this.setDocumentTitle(title);
  }

  static itemsPerFlexRow(container) {
    const children = Array.from(container.children);
    const rows = {};

    children.forEach((child) => {
      const top = child.offsetTop;
      if (!rows[top]) {
        rows[top] = [];
      }
      rows[top].push(child);
    });

    return Object.values(rows).map((rowItems) => rowItems.length);
  }
}
