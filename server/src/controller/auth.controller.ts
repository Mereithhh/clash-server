import { Body, Controller, Get, Post } from '@nestjs/common';


@Controller('/api')
export class AuthController {
  constructor() { }
  @Post("/login")
  async login(@Body() body: any) {
    const { username, password } = body;
    const p = process.env["PASSWD"] || "admin"
    if (username == "mereith" && password == p) {
      return {
        data: "52CJPHpiC9BkRWLyCuzuJkS&nQyUC*e5e#Wsw9gBHo3SE5NTo!NpHFa68TRr3RPwQ*Tc#F7yDH2C@g8xf9criQ8ykBtMKGfX#v5$bgc4H7txeJSfUReha8M3QfwJZHgv",
        status: "success"
      }
    } else {
      return {
        data: "wrong username or password",
        status: "fail"
      }
    }
  }
}
