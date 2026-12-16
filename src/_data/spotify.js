import querystring from "querystring";
import { AssetCache } from "@11ty/eleventy-fetch";
import { fetchWithFallback } from "../_utils/fetchWithFallback.js";
import { recordStatusEvent } from "../_utils/statusLog.js";

const {
  SPOTIFY_CLIENT_ID: client_id,
  SPOTIFY_CLIENT_SECRET: client_secret,
  SPOTIFY_REFRESH_TOKEN: refresh_token,
} = process.env;

const api_endpoint = "https://api.spotify.com/v1/me/player/currently-playing";
const auth_endpoint = "https://accounts.spotify.com/api/token";

async function fetchAccessToken() {
  let accessToken = "";

  //Cache access token
  let accessTokenCache = new AssetCache("token");

  if (!client_id || !client_secret || !refresh_token) {
    console.warn(
      "Spotify credentials missing, using cached token if available",
    );
    try {
      return await accessTokenCache.getCachedValue();
    } catch (e) {
      return "";
    }
  }

  if (accessTokenCache.isCacheValid("1h")) {
    accessToken = await accessTokenCache.getCachedValue();
  } else {
    let response = await fetch(auth_endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization:
          "Basic " +
          Buffer.from(client_id + ":" + client_secret).toString("base64"),
      },
      body: querystring.stringify({
        grant_type: "refresh_token",
        refresh_token,
      }),
    });

    if (response.status == 204 || response.status >= 400) {
      console.warn(
        "Unable to fetch Spotify access token, using cached token if available",
      );
      try {
        accessToken = await accessTokenCache.getCachedValue();
      } catch (e) {
        accessToken = "";
      }
    } else {
      const data = await response.json();
      accessToken = data.access_token || "";
      if (accessToken) {
        await accessTokenCache.save(accessToken, "string");
      }
    }
  }
  return accessToken;
}

export default async function () {
  const fallback = {
    nowPlaying: {
      album: "Meteora (Bonus Edition)",
      albumImageUrl:
        "https://i.scdn.co/image/ab67616d0000b27389a8fab8bf8cd2b77da1fd17",
      artist: "Linkin Park",
      isPlaying: true,
      songUrl: "https://open.spotify.com/track/3fjmSxt0PskST13CSdBUFx",
      title: "Somewhere I Belong",
    },
  };

  const nowPlayingCache = new AssetCache("now-playing");

  async function getCachedOrFallback({ markIdle = false } = {}) {
    try {
      const cached = await nowPlayingCache.getCachedValue();
      if (cached?.nowPlaying) {
        return markIdle
          ? { nowPlaying: { ...cached.nowPlaying, isPlaying: false } }
          : cached;
      }
    } catch {
      // No cached track available
    }
    return markIdle
      ? { nowPlaying: { ...fallback.nowPlaying, isPlaying: false } }
      : fallback;
  }

  if (!client_id || !client_secret || !refresh_token) {
    console.warn("Spotify credentials missing, using cached track or fallback");
    await recordStatusEvent({
      level: "warn",
      source: "data:now-playing",
      message: "Spotify credentials missing",
      fallback: "cache",
    });
    return getCachedOrFallback();
  }

  return fetchWithFallback({
    cacheKey: "now-playing",
    cacheDuration: "1m",
    timeoutMs: 5000,
    fallbackData: fallback,
    fetchFn: async () => {
      let accessToken = await fetchAccessToken();
      if (!accessToken) {
        throw new Error("Unable to obtain Spotify access token");
      }

      let response = await fetch(api_endpoint, {
        headers: {
          Authorization: "Bearer " + accessToken,
        },
      });

      // 204 No Content is the normal idle state when nothing is playing.
      if (response.status === 204) {
        return getCachedOrFallback({ markIdle: true });
      }

      if (response.status >= 400) {
        throw new Error(`Spotify API returned error status ${response.status}`);
      }

      const song = await response.json();

      // Handle case when item is null (e.g., podcast episodes or ads)
      if (!song.item) {
        return getCachedOrFallback({ markIdle: true });
      }

      const isPlaying = song.is_playing;
      const title = song.item.name;
      const artist = song.item.artists
        .map((_artist) => _artist.name)
        .join(", ");
      const album = song.item.album.name;
      const albumImageUrl = song.item.album.images[0].url;
      const songUrl = song.item.external_urls.spotify;

      return {
        nowPlaying: {
          album,
          albumImageUrl,
          artist,
          isPlaying,
          songUrl,
          title,
        },
      };
    },
  });
}
