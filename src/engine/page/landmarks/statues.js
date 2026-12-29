import { addDoubleEagle, addStatueBust, addWingedGlory, withFarBox } from '../../shared/landmarks/statues.js';

const addBust = withFarBox(addStatueBust);

const addGlory = withFarBox(addWingedGlory);

export const addEagle = withFarBox(addDoubleEagle);
