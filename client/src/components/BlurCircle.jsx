const BlurCircle = ({
    top = "auto",
    left = "auto",
    right = "auto",
    bottom = "auto",
    size = "100px",
    opacity = 0.4,
    color = "39, 39, 42",
}) => {
    return (
        <div
            className="absolute rounded-full pointer-events-none"
            style={{
                top,
                left,
                right,
                bottom,
                width: size,
                height: size,
                background: `rgba(${color}, ${opacity})`,
                filter: "blur(200px)",
                zIndex: 1,
            }}
        />
    );
};

export default BlurCircle;
