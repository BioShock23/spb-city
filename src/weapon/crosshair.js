export const STYLE = `#aim{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none}
    #aim i{position:absolute;left:-1px;top:-6px;width:2px;height:12px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.4);transform:rotate(var(--turn)) translateY(calc(-6px - var(--gap)))}`;
export const MARKS = [0, 90, 180, 270].map((turn) => `<i style="--turn:${turn}deg"></i>`).join('');
