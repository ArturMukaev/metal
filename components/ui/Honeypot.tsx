import { forwardRef } from "react";

/**
 * Скрытое поле-ловушка для ботов. Человек его не видит и не заполняет,
 * а боты заполняют все поля подряд — такие заявки сервер отбрасывает.
 */
export const Honeypot = forwardRef<HTMLInputElement>(
  function Honeypot(_props, ref) {
    return (
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "-10000px",
          top: "auto",
          width: 1,
          height: 1,
          overflow: "hidden",
        }}
      >
        <label>
          Не заполняйте это поле
          <input
            ref={ref}
            type="text"
            name="site_url"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </label>
      </div>
    );
  }
);
