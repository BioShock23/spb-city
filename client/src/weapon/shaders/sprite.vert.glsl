// Плоские пятна: след пули, вспышка, дым, метка прицела.
layout(location=0) in vec4 position; layout(location=1) in vec4 color; layout(location=2) in vec2 corner;
       out vec4 c; out vec2 q; void main(){ c=color; q=corner; gl_Position=position; }
