import { addDoubleEagle, addStatueBust, addWingedGlory, withFarBox } from '../../shared/landmarks/statues.ts';

const addBust = withFarBox(addStatueBust);

const addGlory = withFarBox(addWingedGlory);

export const addEagle = withFarBox(addDoubleEagle);
