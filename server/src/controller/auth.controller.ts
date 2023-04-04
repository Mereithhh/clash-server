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
        data: global.token,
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
