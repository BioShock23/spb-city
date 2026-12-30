import { queryElement } from '../../boot/page-context.ts';
import { enterCity } from '../../boot/enter-city.ts';
import { cancelJump, goToBuilding, placePlayer, placementState } from '../../player/placement.ts';
import { showToast } from '../hud.ts';
import { rideToStation } from '../../player/metro-mode.ts';
import { searchPlaces } from '../place-search.ts';
import type { SearchOption } from '../place-search.ts';

/** строка поиска адреса и список найденного */
export function createSearchBox() {
  const resultList = queryElement('#res');
  const searchInput = queryElement<HTMLInputElement>('#q');
  let searchResults: SearchOption[] = [];
  const closeSearch = () => {
    resultList.classList.remove('on');
    searchInput.blur();
  };
  const openResult = (option: SearchOption | undefined) => {
    if (option) {
      closeSearch();

      searchInput.value = '';
      if (option.run) {
        option.run();
        return;
      }
      if (option.station) {
        enterCity();
        return rideToStation(option.station);
      }
      if (option.viewpoint) {
        cancelJump();
        placementState.playerMode = 'walk';
        placePlayer(option.viewpoint[1], option.viewpoint[2], option.viewpoint[3]);
      } else {
        goToBuilding(option.b!);
      }
      showToast(option.title);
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
      resultButton.textContent = option.title;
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
