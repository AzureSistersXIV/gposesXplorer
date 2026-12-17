/**
 * FetchFactory is responsible for handling API requests related to sources
 * and updating the DOM with the fetched data.
 */
export class FetchFactory {
  static async ensureSuccess(response) {
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    return response;
  }

  static async fetchNewSource(host) {
    return await fetch(`${host}api/new.php`)
      .then((res) => this.ensureSuccess(res))
      .then((res) => res.json())
      .then((sources) => {
        return Object.entries(sources);
      });
  }

  static async fetchSources(host, isNsfw) {
    return await fetch(`${host}api/sources.php?isNsfw=${isNsfw}`)
      .then((res) => this.ensureSuccess(res))
      .then((res) => res.json())
      .then((sources) => {
        if (Object.entries(sources).length > 0) {
          return Object.entries(sources);
        } else {
          throw new Error("No folder available !");
        }
      });
  }

  static async fetchLast(host, isNsfw = false, folder = false) {
    return await fetch(`${host}api/last.php?isNsfw=${isNsfw}&folder=${folder}`)
    .then((res) => this.ensureSuccess(res))
    .then((res) => res.json())
    .then((contents) => {      
      if(contents.length > 24){
        return Array.from(contents).slice(0,24);
      } else if (contents.length > 0){
        return Array.from(contents);
      } else {
        throw new Error("No recent addition!");
      }
    });
  }

  static async fetchFolders(host, link) {
    return await fetch(`${host}api/folders.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ source: link }),
    })
      .then((res) => this.ensureSuccess(res))
      .then((res) => res.json())
      .then((folders) => {
        if (Object.entries(folders).length > 0) {
          return Object.entries(folders);
        } else {
          return [];
        }
      });
  }

  static async fetchThumbnails(host, link) {
    return await fetch(`${host}api/thumbnails.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ source: link }),
    })
      .then((res) => this.ensureSuccess(res))
      .then((res) => res.json())
      .then((thumbnails) => {
        if (Object.entries(thumbnails).length > 0) {
          return Object.entries(thumbnails);
        } else {
          return [];
        }
      });
  }

  static async fetchZipStatus(host, link) {
    return await fetch(`${host}api/zip.php?folder=${link}`)
    .then((res) => this.ensureSuccess(res))
    .then((res) => res.json())
    .then((contents) => {      
      return contents.success;
    });
  }
}
