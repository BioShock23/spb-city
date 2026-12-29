import { queryElement } from '../../boot/page-context.js';
import { enterCity } from '../../boot/enter-city.js';
import { cancelJump, goToBuilding, placePlayer, placementState } from '../../player/placement.js';
import { showToast } from '../hud.js';
import { rideToStation } from '../../player/metro-mode.js';
import { searchPlaces } from '../place-search.js';
import { cityTour, stopTour } from '../../tour/city-tour.js';

/** строка поиска адреса и список найденного */
export function createSearchBox() {
  const resultList = queryElement('#res');
  const searchInput = queryElement('#q');
  let searchResults = [];
  const closeSearch = () => {
    resultList.classList.remove('on');
    searchInput.blur();
  };
  const openResult = (option) => {
    if (option) {
      closeSearch();
      if (cityTour) {
        stopTour(1);
      }
      searchInput.value = '';
      if (option.f) {
        option.f();
        return;
      }
      if (option.m) {
        enterCity();
        return rideToStation(option.m);
      }
      if (option.p) {
        cancelJump();
        placementState.playerMode = 'walk';
        placePlayer(option.p[1], option.p[2], option.p[3]);
      } else {
        goToBuilding(option.b);
      }
      showToast(option.t);
      enterCity();
    }
  };
  const refreshResults = () => {
    searchResults = searchPlaces(searchInput.value);
    resultList.innerHTML = '';
    if (!searchResults.length) {
      resultList.innerHTML = '<i>Такого адреса на карте нет</i>';
    }
    searchResults.forEach((option, unusedIndex) => {
      const resultButton = document.createElement('button');
      resultButton.textContent = option.t;
      resultButton.onmousedown = (pressEvent) => {
        pressEvent.preventDefault();
        openResult(option);
      };
      resultList.append(resultButton);
    });
    resultList.classList.add('on');
  };
  const listen = () => {
    searchInput.oninput = refreshResults;
    searchInput.onfocus = () => {
      placementState.pressedKeys = {};
      refreshResults();
    };
    searchInput.onblur = () => setTimeout(() => resultList.classList.remove('on'), 150);
    searchInput.onkeydown = (keyEvent) => {
      keyEvent.stopPropagation();
      if (keyEvent.key == 'Enter') {
        openResult(searchResults[0]);
      }
      if (keyEvent.key == 'Escape') {
        closeSearch();
      }
    };
  };
  return { searchInput, openResult, listen };
}
