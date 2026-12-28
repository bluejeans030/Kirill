import styled from "styled-components";

const StyledGalerie = styled.div`
  background: #121316;
  color: #f1efe8;
  container-type: inline-size;
  height: 100%;
  position: relative;
  width: 100%;

  button {
    background: none;
    color: inherit;
    cursor: pointer;
    font: inherit;

    * {
      cursor: pointer;
    }
  }

  > div {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 16px;
    scrollbar-color: #5a5c66 transparent;
  }

  header {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-bottom: 14px;

    h1 {
      font-size: 26px;
      font-weight: 700;
    }

    span {
      color: #a5a49c;
      font-size: 13px;
    }

    button {
      border: 1px solid #4a4c55;
      border-radius: 6px;
      font-size: 13px;
      margin-left: auto;
      min-height: 36px;
      padding: 0 12px;
    }
  }

  ul {
    align-content: start;
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    list-style: none;

    button {
      display: block;
      text-align: left;
      width: 100%;
    }

    img {
      aspect-ratio: 4 / 3;
      background: #24262c;
      border-radius: 4px;
      display: block;
      object-fit: cover;
      width: 100%;
    }
  }

  section {
    background: #08090b;
    inset: 0;
    position: absolute;

    > div {
      display: flex;
      height: 100%;
      overflow: auto hidden;
      overscroll-behavior: contain;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    figure {
      flex: 0 0 100%;
      height: 100%;
      scroll-snap-align: center;
      scroll-snap-stop: always;
    }

    img {
      display: block;
      height: 100%;
      object-fit: contain;
      width: 100%;
    }

    > button {
      background: rgb(18 19 22 / 72%);
      border-radius: 50%;
      font-size: 28px;
      height: 44px;
      left: 10px;
      line-height: 1;
      position: absolute;
      top: calc(50% - 22px);
      width: 44px;

      &:disabled {
        opacity: 25%;
      }

      &:nth-of-type(2) {
        left: auto;
        right: 10px;
      }

      &:nth-of-type(3) {
        left: auto;
        right: 10px;
        top: 10px;
      }
    }
  }

  button:focus-visible {
    outline: 3px solid #ffcf3f;
    outline-offset: 2px;
  }

  @container (width < 480px) {
    ul {
      gap: 8px;
      grid-template-columns: 1fr 1fr;
    }
  }
`;

export default StyledGalerie;
